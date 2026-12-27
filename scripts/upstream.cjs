// The upstream releases behind each vcl.target and how to read their files, shared by the generators.
// Varnish Cache 9 (https://github.com/varnish/varnish) and Vinyl Cache 9
// (https://code.vinyl-cache.org/vinyl-cache/vinyl-cache) both continue Varnish Cache 8.0.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const VINYL = {
  repository: 'https://code.vinyl-cache.org/vinyl-cache/vinyl-cache',
  raw: (tag, file) => `https://code.vinyl-cache.org/api/v1/repos/vinyl-cache/vinyl-cache/raw/${file}?ref=${tag}`,
  tagPrefix: 'vinyl-cache-',
};
const VARNISH = {
  repository: 'https://github.com/varnish/varnish',
  raw: (tag, file) => `https://raw.githubusercontent.com/varnish/varnish/${tag}/${file}`,
  tagPrefix: 'varnish-',
};

/** Same order as `targets` in server/src/model.ts; `after` is the release each one continues. */
const RELEASES = [
  { target: 'varnish-4.0', tag: 'varnish-4.0.5', source: VINYL },
  { target: 'varnish-4.1', tag: 'varnish-4.1.11', source: VINYL, after: 'varnish-4.0' },
  { target: 'varnish-7.7', tag: 'varnish-7.7.3', source: VINYL, after: 'varnish-4.1' },
  { target: 'varnish-8.0', tag: 'varnish-8.0.2', source: VINYL, after: 'varnish-7.7' },
  { target: 'varnish-9.0', tag: 'varnish-9.0.5', source: VARNISH, after: 'varnish-8.0' },
  { target: 'varnish-9.1', tag: 'varnish-9.1.1', source: VARNISH, after: 'varnish-9.0' },
  { target: 'vinyl-9.0', tag: 'vinyl-cache-9.0.2', source: VINYL, after: 'varnish-8.0' },
  { target: 'vinyl-9.1', tag: 'vinyl-cache-9.1.0', source: VINYL, after: 'vinyl-9.0' },
];

function parseArgs(argv) {
  const args = { cache: undefined, check: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--cache') args.cache = argv[++i];
    else if (argv[i] === '--check') args.check = true;
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  return args;
}

/** The text of `file` at the release's tag, or undefined if it does not exist there. */
async function fetchFile(release, file, cacheDir) {
  const url = release.source.raw(release.tag, file);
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

function releaseKey(version) {
  const match = /^(\d+)\.(\d+)\.\d+$/.exec(version);
  return match ? Number(match[1]) * 1000 + Number(match[2]) : 0;
}

/** Tags of a newer minor or major release than the pinned ones, in either project. */
function newerReleases() {
  return [VARNISH, VINYL].flatMap((source) => {
    const key = (tag) => tag.startsWith(source.tagPrefix) ? releaseKey(tag.slice(source.tagPrefix.length)) : 0;
    const pinned = Math.max(...RELEASES.filter((release) => release.source === source).map((release) => key(release.tag)));
    const refs = execFileSync('git', ['ls-remote', '--tags', '--refs', source.repository], { encoding: 'utf8', timeout: 60_000 });
    return refs.split('\n').map((line) => line.split('refs/tags/')[1] ?? '').filter((tag) => key(tag) > pinned);
  });
}

const sources = (releases) => `${releases.map((release) => release.tag).join(', ')}\n// (varnish-9.* from ${VARNISH.repository}, the others from ${VINYL.repository})`;

module.exports = { RELEASES, fetchFile, newerReleases, parseArgs, sources };
