#!/usr/bin/env node
// Regenerates server/src/vmods.generated.ts from the `.vcc` interface files of
// the VMODs bundled with Varnish Cache / Vinyl Cache
// (https://code.vinyl-cache.org/vinyl-cache/vinyl-cache, vmod/vmod_*.vcc).
// Run with `npm run vmods:generate`.
//
//   --cache <dir>   keep downloaded files in <dir> and reuse them on later runs
//   --check         fail if the generated catalog differs from the committed one,
//                   or if upstream tagged a release newer than the pinned ones

const fs = require('node:fs');
const path = require('node:path');

const API = 'https://code.vinyl-cache.org/api/v1/repos/vinyl-cache/vinyl-cache';
const OUTPUT = path.resolve(__dirname, '..', 'server', 'src', 'vmods.generated.ts');
// Oldest first: a symbol's `since` is the first release that has it, `removedIn`
// the first release after its last appearance. Functions already in the oldest
// release are treated as available on every older target.
const RELEASES = [
  { target: 'varnish-7.7', tag: 'varnish-7.7.3' },
  { target: 'varnish-8.0', tag: 'varnish-8.0.2' },
  { target: 'vinyl-9.0', tag: 'vinyl-cache-9.0.2' },
  { target: 'vinyl-9.1', tag: 'vinyl-cache-9.1.0' },
];
const MODULES = ['std', 'directors', 'blob', 'cookie', 'h2', 'math', 'proxy', 'purge', 'unix'];
const MAX_DOC_CHARS = 600;

function parseArgs(argv) {
  const args = { cache: undefined, check: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--cache') args.cache = argv[++i];
    else if (argv[i] === '--check') args.check = true;
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  return args;
}

async function fetchText(url, cacheDir) {
  const cacheFile = cacheDir ? path.join(cacheDir, url.replace(/^https:\/\//, '').replace(/[^\w.-]+/g, '__')) : undefined;
  if (cacheFile && fs.existsSync(cacheFile)) return fs.readFileSync(cacheFile, 'utf8');
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`GET ${url} -> ${response.status}`);
  const body = await response.text();
  if (cacheFile) {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cacheFile, body);
  }
  return body;
}

/** Joins a `$Function`/`$Method`/`$Object` declaration that wraps over several lines. */
function declaration(lines, start) {
  let text = lines[start];
  let index = start;
  const balance = (value) => (value.match(/\(/g) ?? []).length - (value.match(/\)/g) ?? []).length;
  while (balance(text) > 0 && index + 1 < lines.length) text += ' ' + lines[++index].trim();
  return { text: text.replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim(), end: index };
}

/** First prose paragraph after a declaration, with reStructuredText markup simplified. */
function firstParagraph(lines, from) {
  const paragraph = [];
  for (let index = from; index < lines.length; index++) {
    const line = lines[index];
    if (line.startsWith('$')) break;
    if (!line.trim()) { if (paragraph.length) break; continue; }
    if (/^\s/.test(line) || /^(Example|Examples)\b/.test(line)) { if (paragraph.length) break; continue; }
    paragraph.push(line.trim());
  }
  let doc = paragraph.join(' ').replace(/\s{2,}/g, ' ')
    .replace(/``([^`]+)``/g, '`$1`')
    .replace(/`_\b/g, '`')
    .replace(/:ref:`([^`<]+?)\s*(?:<[^>]+>)?`/g, '$1')
    .replace(/::$/, ':');
  if (doc.length > MAX_DOC_CHARS) doc = doc.slice(0, doc.lastIndexOf(' ', MAX_DOC_CHARS)) + ' …';
  return doc;
}

function parseVcc(source) {
  const lines = source.split(/\r?\n/);
  const module = { description: '', functions: {}, objects: {} };
  let last;
  let object;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const moduleMatch = /^\$Module\s+\w+\s+\d+\s+"([^"]*)"/.exec(line);
    if (moduleMatch) { module.description = moduleMatch[1]; continue; }
    const alias = /^\$Alias\s+(\.?\w+)\s+(\.?\w+)/.exec(line);
    if (alias) {
      const [, name, targetName] = alias;
      if (!name.startsWith('.') && module.functions[targetName]) module.functions[name] = { ...module.functions[targetName], doc: `Alias of \`${targetName}()\`.` };
      continue;
    }
    const restrict = /^\$Restrict\s+(.+)$/.exec(line);
    if (restrict && last) { last.restrict = restrict[1].trim().split(/\s+/); continue; }
    const kind = /^\$(Function|Object|Method)\s/.exec(line);
    if (!kind) continue;
    const { text, end } = declaration(lines, index);
    const doc = firstParagraph(lines, end + 1);
    index = end;
    if (kind[1] === 'Function') {
      const match = /^\$Function\s+(\S+)\s+(\w+)\s*(\(.*\))?/.exec(text);
      last = { signature: `${match[1]} ${match[2]}${match[3] ?? '()'}`, doc };
      module.functions[match[2]] = last;
      object = undefined;
    } else if (kind[1] === 'Object') {
      const match = /^\$Object\s+(\w+)\s*(\(.*\))?/.exec(text);
      object = { signature: `new x = ${match[1]}${match[2] ?? '()'}`, doc, methods: {} };
      module.objects[match[1]] = object;
      last = object;
    } else {
      const match = /^\$Method\s+(\S+)\s+\.(\w+)\s*(\(.*\))?/.exec(text);
      last = { signature: `${match[1]} .${match[2]}${match[3] ?? '()'}`, doc };
      object.methods[match[2]] = last;
    }
  }
  return module;
}

function markVersions(perRelease, select) {
  const merged = {};
  RELEASES.forEach((release, position) => {
    for (const [name, entry] of Object.entries(select(perRelease[position]))) {
      merged[name] = { ...entry, firstSeen: merged[name]?.firstSeen ?? position, lastSeen: position };
    }
  });
  const result = {};
  for (const name of Object.keys(merged).sort()) {
    const { firstSeen, lastSeen, ...entry } = merged[name];
    if (firstSeen > 0) entry.since = RELEASES[firstSeen].target;
    if (lastSeen < RELEASES.length - 1) entry.removedIn = RELEASES[lastSeen + 1].target;
    result[name] = entry;
  }
  return result;
}

async function buildCatalog(cacheDir) {
  const modules = {};
  for (const name of MODULES) {
    const perRelease = [];
    for (const release of RELEASES) {
      const source = await fetchText(`${API}/raw/vmod/vmod_${name}.vcc?ref=${release.tag}`, cacheDir);
      perRelease.push(source ? parseVcc(source) : { description: '', functions: {}, objects: {} });
    }
    const latest = perRelease[perRelease.length - 1];
    const firstRelease = perRelease.findIndex((module) => module.description);
    const objects = markVersions(perRelease, (module) => module.objects);
    for (const [objectName, object] of Object.entries(objects)) {
      object.methods = markVersions(perRelease, (module) => module.objects[objectName]?.methods ?? {});
    }
    modules[name] = {
      description: latest.description,
      ...(firstRelease > 0 ? { since: RELEASES[firstRelease].target } : {}),
      functions: markVersions(perRelease, (module) => module.functions),
      objects,
    };
  }
  return modules;
}

function render(modules) {
  const sources = RELEASES.map((release) => `${release.tag}`).join(', ');
  return `// Generated by scripts/generate-vmods.cjs from the bundled VMOD .vcc files of
// ${sources} (${API.replace('/api/v1/repos', '')}).
// Do not edit by hand; run \`npm run vmods:generate\`.

export interface VmodSymbol { signature: string; doc: string; since?: string; removedIn?: string; restrict?: string[] }
export interface VmodObject extends VmodSymbol { methods: Record<string, VmodSymbol> }
export interface Vmod { description: string; since?: string; functions: Record<string, VmodSymbol>; objects: Record<string, VmodObject> }

export const vmodCatalog: Record<string, Vmod> = ${JSON.stringify(modules, null, 2)};
`;
}

function releaseKey(tag) {
  const match = /^vinyl-cache-(\d+)\.(\d+)\.0$/.exec(tag);
  return match ? Number(match[1]) * 1000 + Number(match[2]) : undefined;
}

async function newerReleases() {
  const pinned = releaseKey(RELEASES[RELEASES.length - 1].tag);
  const tags = JSON.parse(await fetchText(`${API}/tags?limit=50`));
  return tags.map((tag) => tag.name).filter((name) => (releaseKey(name) ?? 0) > pinned);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const output = render(await buildCatalog(args.cache));
  if (!args.check) {
    fs.writeFileSync(OUTPUT, output);
    console.log(`Wrote ${path.relative(process.cwd(), OUTPUT)}`);
    return;
  }
  const problems = [];
  if (fs.readFileSync(OUTPUT, 'utf8') !== output) problems.push(`${path.relative(process.cwd(), OUTPUT)} is out of date; run npm run vmods:generate.`);
  const newer = await newerReleases();
  if (newer.length) problems.push(`Upstream released ${newer.join(', ')}; add it to RELEASES in scripts/generate-vmods.cjs and a matching vcl.target.`);
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else console.log('VMOD catalog is up to date.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
