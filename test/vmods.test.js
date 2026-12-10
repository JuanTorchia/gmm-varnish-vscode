const fs = require('node:fs');
const path = require('node:path');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { defaults, vmodCatalog } = require('../server/out/model.js');
const { validateVclDocument } = require('../server/out/validation.js');

function diagnose(text, settings = {}) {
  return validateVclDocument(TextDocument.create('file:///test.vcl', 'vcl', 1, text), { ...defaults, ...settings });
}
const codes = (diagnostics) => diagnostics.map((diagnostic) => diagnostic.code);
const vcl = (body) => `vcl 4.1;\nimport std;\nimport directors;\n${body}`;

test('the production fallback-director reproduction has no diagnostics', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'examples', 'directors', 'default.vcl'), 'utf8');
  expect(diagnose(text)).toEqual([]);
  expect(diagnose(text, { target: 'vinyl-9.1' })).toEqual([]);
});

test('std matches the upstream vmod_std interface', () => {
  const std = Object.keys(vmodCatalog.std.functions);
  for (const name of ['ban', 'ban_error', 'blobread', 'bytes', 'cache_req_body', 'collect_all', 'file_exists', 'fileread', 'fnmatch', 'getenv',
    'late_100_continue', 'now', 'round', 'set_ip_tos', 'strftime', 'strstr', 'syslog', 'timed_call']) expect(std).toContain(name);
  for (const name of ['itoa', 'set_ip', 'strlen', 'suffix']) expect(std).not.toContain(name);
  expect(Object.keys(vmodCatalog.directors.objects)).toEqual(expect.arrayContaining(['fallback', 'round_robin', 'shard', 'shard_param']));
});

test('reports std functions that do not exist', () => {
  const diagnostics = diagnose(vcl('sub vcl_recv {\n  set req.http.x = std.itoa(1);\n  set req.http.y = std.strlen("a");\n}\n'));
  expect(diagnostics.map((diagnostic) => diagnostic.message)).toEqual(['Unknown std VMOD function itoa().', 'Unknown std VMOD function strlen().']);
});

test('backends added to a director or selected anywhere are used', () => {
  const backends = 'backend a { .host = "a"; }\nbackend b { .host = "b"; }\nbackend c { .host = "c"; }\nbackend unused { .host = "b"; }\n';
  const text = vcl(`${backends}sub vcl_init {\n  new rr = directors.round_robin();\n  rr.add_backend(b);\n}\nsub vcl_backend_fetch {\n  set bereq.backend = c;\n}\n`);
  const unused = diagnose(text).filter((diagnostic) => diagnostic.code === 'vcl-unused-backend');
  expect(unused.map((diagnostic) => diagnostic.message)).toEqual(['Backend unused is declared but never selected.']);
});

test('the first declared backend is the implicit default', () => {
  expect(codes(diagnose('vcl 4.1;\nbackend origin { .host = "a"; }\n'))).toEqual([]);
});

test('Vinyl Cache 9.1 additions require the vinyl-9.1 target', () => {
  const text = 'vcl 4.1;\nimport std;\nimport math;\nsub vcl_deliver {\n  std.collect_all(resp);\n  set resp.http.x = math.strfromd("%.2f", 1.5);\n}\n';
  expect(diagnose(text, { target: 'vinyl-9.1' })).toEqual([]);
  expect(diagnose(text, { target: 'vinyl-9.0' }).map((diagnostic) => diagnostic.message)).toEqual([
    'vmod_math requires Vinyl Cache 9.1.',
    'std.collect_all() requires Vinyl Cache 9.1.',
    'math.strfromd() requires Vinyl Cache 9.1.',
  ]);
});

test('std conversion functions removed in Varnish Cache 8.0 are upgrade findings', () => {
  const text = vcl('sub vcl_recv {\n  set req.http.x = std.real2integer(1.5, 0);\n  set req.http.y = std.time2real(now, 0.0);\n}\n');
  expect(codes(diagnose(text, { target: 'varnish-7.7' }))).toEqual([]);
  expect(codes(diagnose(text, { target: 'vinyl-9.0', upgradeChecks: false }))).toEqual([]);
  expect(diagnose(text, { target: 'vinyl-9.1' }).map((diagnostic) => [diagnostic.code, diagnostic.severity, diagnostic.message])).toEqual([
    ['vcl-removed-function', 1, 'std.real2integer() is not available in Vinyl Cache 9.1; use std.integer(real=...).'],
    ['vcl-removed-function', 1, 'std.time2real() is not available in Vinyl Cache 9.1; use std.real(time=...).'],
  ]);
});

test('std.rfc_ttl() still requires Vinyl Cache 9.0', () => {
  const text = vcl('sub vcl_backend_response {\n  std.rfc_ttl();\n}\n');
  expect(codes(diagnose(text, { target: 'varnish-7.7' }))).toEqual(['vcl-version']);
  expect(codes(diagnose(text, { target: 'vinyl-9.0' }))).toEqual([]);
});

test('VMOD objects and calls on instances are not module functions', () => {
  const text = vcl('sub vcl_init {\n  new std2 = directors.hash();\n  new h = directors.shard_param();\n  h.set(by=KEY, key=1);\n}\n');
  expect(diagnose(text)).toEqual([]);
});

test('calling another bundled VMOD still requires its import', () => {
  expect(codes(diagnose('vcl 4.1;\nsub vcl_recv {\n  cookie.parse(req.http.Cookie);\n}\n'))).toEqual(['vcl-vmod-import']);
});
