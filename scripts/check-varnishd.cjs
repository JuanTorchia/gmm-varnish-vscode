#!/usr/bin/env node
// Compiles test/fixtures/varnishd-9/*.vcl with the varnishd of the official
// `varnish` Docker images and fails unless it rejects exactly the programs whose
// `# EXPECT <target>:` line lists diagnostics. test/varnish9.test.js checks that
// the language server reports those same diagnostics.
// Run with `npm run varnishd:check`; it needs Docker.

const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');

const IMAGES = { 'varnish-9.0': 'varnish:9.0.5', 'varnish-9.1': 'varnish:9.1.1' };
const root = path.resolve(__dirname, '..', 'test', 'fixtures', 'varnishd-9');
const compile = 'for file in /vcl/*.vcl; do if message=$(varnishd -C -f "$file" 2>&1); then echo "$(basename "$file") accepted"; else echo "$(basename "$file") rejected"; echo "$message" >&2; fi; done';

async function check([target, image]) {
  const { stdout, stderr } = await promisify(execFile)('docker', ['run', '--rm', '-v', `${root}:/vcl:ro`, '--entrypoint', 'sh', image, '-c', compile], { maxBuffer: 64 * 1024 * 1024 });
  const actual = Object.fromEntries(stdout.trim().split('\n').map((line) => line.split(' ')));
  const files = fs.readdirSync(root).filter((name) => name.endsWith('.vcl'));
  const wrong = files.filter((name) => {
    const expected = fs.readFileSync(path.join(root, name), 'utf8').includes(`# EXPECT ${target}:`) ? 'rejected' : 'accepted';
    return actual[name] !== expected;
  });
  if (wrong.length) throw new Error(`${image} disagrees on ${wrong.map((name) => `${name} (${actual[name]})`).join(', ')}\n${stderr}`);
  console.log(`${image} agrees on ${files.length} programs.`);
}

Promise.all(Object.entries(IMAGES).map(check)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
