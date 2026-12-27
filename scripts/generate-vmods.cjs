#!/usr/bin/env node
// Regenerates server/src/vmods.generated.ts from the `.vcc` interface files of
// the VMODs bundled with Varnish Cache / Vinyl Cache (vmod/vmod_*.vcc).
// scripts/upstream.cjs pins the releases.
// Run with `npm run vmods:generate`.
//
//   --cache <dir>   keep downloaded files in <dir> and reuse them on later runs
//   --check         fail if the generated catalog differs from the committed one,
//                   or if upstream tagged a release newer than the pinned ones

const fs = require('node:fs');
const path = require('node:path');
const { RELEASES: allReleases, fetchFile, newerReleases, parseArgs, sources } = require('./upstream.cjs');

const OUTPUT = path.resolve(__dirname, '..', 'server', 'src', 'vmods.generated.ts');
// Functions already in the oldest release read are treated as available on every older target.
const RELEASES = allReleases.slice(allReleases.findIndex((release) => release.target === 'varnish-7.7'));
const MODULES = ['std', 'directors', 'blob', 'cookie', 'h2', 'math', 'proxy', 'purge', 'tls', 'unix'];
const MAX_DOC_CHARS = 600;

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
    if (line.startsWith('$Restrict')) continue;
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

/**
 * Merges what each release has. `since` lists the releases that have the entry while the one they
 * continue does not, `removedIn` those that dropped it; both are per project from Varnish Cache 8.0 on.
 */
function markVersions(perRelease, select) {
  const entries = perRelease.map(select);
  const previous = RELEASES.map((release) => RELEASES.findIndex(({ target }) => target === release.after));
  const result = {};
  for (const name of Array.from(new Set(entries.flatMap(Object.keys))).sort()) {
    const has = (index) => name in entries[index];
    const changedTo = (present) => RELEASES.filter((_, index) => previous[index] >= 0 && has(index) === present && has(previous[index]) !== present).map(({ target }) => target);
    const entry = { ...entries.findLast((entry) => name in entry)[name] };
    const since = has(0) ? [] : changedTo(true);
    const removedIn = changedTo(false);
    if (since.length) entry.since = since;
    if (removedIn.length) entry.removedIn = removedIn;
    result[name] = entry;
  }
  return result;
}

async function buildCatalog(cacheDir) {
  const modules = {};
  for (const name of MODULES) {
    const perRelease = [];
    for (const release of RELEASES) {
      const source = await fetchFile(release, `vmod/vmod_${name}.vcc`, cacheDir);
      perRelease.push(source ? parseVcc(source) : undefined);
    }
    const { [name]: bundled } = markVersions(perRelease, (module) => module ? { [name]: { description: module.description } } : {});
    const objects = markVersions(perRelease, (module) => module?.objects ?? {});
    for (const [objectName, object] of Object.entries(objects)) {
      object.methods = markVersions(perRelease, (module) => module?.objects[objectName]?.methods ?? {});
    }
    modules[name] = {
      ...bundled,
      functions: markVersions(perRelease, (module) => module?.functions ?? {}),
      objects,
    };
  }
  return modules;
}

function render(modules) {
  return `// Generated by scripts/generate-vmods.cjs from the bundled VMOD .vcc files of
// ${sources(RELEASES)}.
// Do not edit by hand; run \`npm run vmods:generate\`.

import type { Target } from './model';

export interface VmodSymbol { signature: string; doc: string; since?: readonly Target[]; removedIn?: readonly Target[]; restrict?: readonly string[] }
export interface VmodObject extends VmodSymbol { methods: Record<string, VmodSymbol> }
export interface Vmod { description: string; since?: readonly Target[]; functions: Record<string, VmodSymbol>; objects: Record<string, VmodObject> }

export const vmodCatalog: Record<string, Vmod> = ${JSON.stringify(modules, null, 2)};
`;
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
  const newer = newerReleases();
  if (newer.length) problems.push(`Upstream released ${newer.join(', ')}; add it to RELEASES in scripts/upstream.cjs and a matching vcl.target.`);
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else console.log('VMOD catalog is up to date.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
