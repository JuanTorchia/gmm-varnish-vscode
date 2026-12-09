const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const server = fs.readFileSync(path.join(root, 'server/src/server.ts'), 'utf8');

test('declares VCL and Vinyl Cache marketplace metadata', () => {
  const manifest = require('../package.json');
  expect(manifest.contributes.languages[0].extensions).toContain('.vcl');
  expect(manifest.keywords).toEqual(expect.arrayContaining(['varnish', 'vcl', 'vinyl-cache']));
});

test('ships Vinyl Cache 9.0 upgrade checks', () => {
  expect(server).toContain('beresp.storage_hint was removed in Vinyl Cache 9.0');
  expect(server).toContain('req.ttl is deprecated in Vinyl Cache 9.0; use req.max_age');
});

test('covers built-in subroutine return actions and VMOD catalogs', () => {
  for (const name of ['vcl_recv', 'vcl_backend_response', 'vcl_deliver']) expect(server).toContain(`${name}:`);
  expect(server).toContain("directors: ['round_robin', 'random', 'hash', 'shard']");
});

test('grammar is valid and highlights VCL constructs', () => {
  const grammar = JSON.parse(fs.readFileSync(path.join(root, 'syntaxes/vcl.tmLanguage.json'), 'utf8'));
  expect(grammar.scopeName).toBe('source.vcl');
  expect(JSON.stringify(grammar)).toContain('backend');
});
