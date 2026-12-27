const fs = require('node:fs');
const path = require('node:path');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { defaults, hoverMarkdown, targets } = require('../server/out/model.js');
const { validateVclDocument } = require('../server/out/validation.js');

const validate = (body, target = 'vinyl-9.1') =>
  validateVclDocument(TextDocument.create('file:///test.vcl', 'vcl', 1, `vcl 4.1;\nbackend default { .host = "127.0.0.1"; }\n${body}\n`), { ...defaults, target })
    .map((diagnostic) => `${diagnostic.range.start.line}: ${diagnostic.code}: ${diagnostic.message}`);

test.each([
  ['a # inside a string', 'sub vcl_recv {\n  if (req.url ~ "#") {\n    return (pass);\n  }\n}'],
  ['a \\# regex inside a string (mattiasgeniar varnish templates)', 'sub vcl_recv {\n  if (req.url ~ "\\#") {\n    set req.url = regsub(req.url, "\\#.*$", "");\n  }\n}'],
  ['a // comment', 'sub vcl_recv {\n  // if (req.url ~ "^/a") {\n  return (pass);\n}'],
  ['a /* */ comment', 'sub vcl_recv {\n  /* { */\n  return (pass);\n}'],
  ['a multi-line /* */ comment', 'sub vcl_recv {\n  /*\n  if (req.url ~ "^/a") {\n  */\n  return (pass);\n}'],
  ['{{ }} inside long strings (varnish/toolbox magento1)', 'sub vcl_deliver {\n  // Format: /form_key/XXXX/\n  set resp.http.x = regsub(resp.http.x, {"(name="form_key"[^>]+value=)"(\\w*)""}, {"\\1"{{form_key}}""});\n}'],
  ['braces inside a multi-line long string', 'sub vcl_synth {\n  set resp.body = {"<style>\n  p { color: red; }\n  }}\n</style>"};\n  return (deliver);\n}'],
  ['braces inside inline C', 'C{\n  static int f(void) { return 0; }\n  }\n}C\nsub vcl_recv {\n  return (pass);\n}'],
])('ignores braces in %s', (_, body) => {
  expect(validate(body)).toEqual([]);
});

test('still reports unbalanced braces in code', () => {
  expect(validate('sub vcl_recv {\n  if (req.url ~ "{") {\n    return (pass);\n  }\n}\n}')).toEqual(['7: vcl-parse: Unexpected closing brace.']);
  expect(validate('sub vcl_recv {\n  if (req.url ~ "}") {\n    return (pass);\n}')).toEqual(['6: vcl-parse: 1 closing brace missing.']);
});

test('ignores return actions and subroutines in comments', () => {
  expect(validate('sub vcl_hit {\n  // return (fetch);\n  /* sub vcl_recive {\n  } */\n  return (deliver);\n}')).toEqual([]);
});

test('validates the laradock Varnish configuration without errors or warnings', () => {
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'corpus', 'real-world', 'laradock-default.vcl'), 'utf8');
  const diagnostics = validateVclDocument(TextDocument.create('file:///laradock.vcl', 'vcl', 1, text), { ...defaults, target: 'varnish-4.0', upgradeChecks: false });
  expect(diagnostics.filter((diagnostic) => diagnostic.severity <= 2)).toEqual([]);
});

const builtinRoot = path.join(__dirname, 'fixtures', 'corpus', 'builtin');
test.each([
  ['varnish-4.0', 'varnish-4.0.5.vcl'],
  ['varnish-4.1', 'varnish-4.1.11.vcl'],
  ['varnish-7.7', 'varnish-7.7.3.vcl'],
  ['varnish-8.0', 'varnish-8.0.2.vcl'],
  ['varnish-9.0', 'varnish-9.0.5.vcl'],
  ['varnish-9.1', 'varnish-9.1.1.vcl'],
  ['vinyl-9.0', 'vinyl-cache-9.0.2.vcl'],
  ['vinyl-9.1', 'vinyl-cache-9.1.0.vcl'],
])('validates the upstream builtin.vcl of %s without any diagnostic', (target, name) => {
  const text = fs.readFileSync(path.join(builtinRoot, name), 'utf8');
  expect(validateVclDocument(TextDocument.create(`file:///${name}`, 'vcl', 1, text), { ...defaults, target })).toEqual([]);
});

test('offers a target per supported release', () => {
  expect(targets).toEqual(['varnish-4.0', 'varnish-4.1', 'varnish-7.7', 'varnish-8.0', 'varnish-9.0', 'varnish-9.1', 'vinyl-9.0', 'vinyl-9.1']);
});

test('warns about vcl_* subroutines the target does not define', () => {
  expect(validate('sub vcl_recive {\n  return (hash);\n}', 'varnish-7.7')).toEqual([
    '2: vcl-reserved-subroutine: vcl_recive is not a built-in subroutine of Varnish Cache 7.7; names starting with vcl_ are reserved. Did you mean vcl_recv?',
  ]);
  expect(validate('sub vcl_custom {\n}', 'vinyl-9.1')).toEqual([
    '2: vcl-reserved-subroutine: vcl_custom is not a built-in subroutine of Vinyl Cache 9.1; names starting with vcl_ are reserved.',
  ]);
  expect(validate('sub my_recv {\n}\nsub vcl_req_host {\n}\nsub vcl_builtin_recv {\n}', 'varnish-7.7')).toEqual([]);
});

test('reports subroutines that only newer targets define', () => {
  expect(validate('sub vcl_backend_refresh {\n  return (merge);\n}', 'varnish-7.7')).toEqual([
    '2: vcl-version: vcl_backend_refresh requires Varnish Cache 8.0.',
  ]);
  expect(validate('sub vcl_req_host {\n}', 'varnish-4.1')).toEqual([
    '2: vcl-version: vcl_req_host requires Varnish Cache 7.7.',
  ]);
});

const refresh = [
  'sub vcl_backend_refresh {',
  '  if (!obj_stale.is_valid || obj_stale.status != 200 || obj_stale.http.ETag != beresp.http.ETag) {',
  '    return (error(503, "Invalid object for refresh"));',
  '  }',
  '  if (beresp.was_304 && obj_stale.ttl > 0s) {',
  '    set beresp.ttl = 1h;',
  '    set beresp.http.x-refreshed = bereq.url;',
  '    return (merge);',
  '  }',
  '  if (obj_stale.age > 1d) { return (beresp); }',
  '  return (obj_stale);',
  '}',
].join('\n');

test.each(['varnish-8.0', 'varnish-9.0', 'varnish-9.1', 'vinyl-9.0', 'vinyl-9.1'])('accepts its returns and variables on %s', (target) => {
  expect(validate(refresh, target)).toEqual([]);
});

test('reports it on older targets', () => {
  expect(validate(refresh, 'varnish-7.7')).toEqual([
    '2: vcl-version: vcl_backend_refresh requires Varnish Cache 8.0.',
    '3: vcl-version: obj_stale.is_valid requires Varnish Cache 8.0.',
    '3: vcl-version: obj_stale.status requires Varnish Cache 8.0.',
    '3: vcl-version: obj_stale.http.ETag requires Varnish Cache 8.0.',
    '6: vcl-version: obj_stale.ttl requires Varnish Cache 8.0.',
    '11: vcl-version: obj_stale.age requires Varnish Cache 8.0.',
  ]);
});

test('checks where obj_stale is available and that it is read-only', () => {
  expect(validate('sub vcl_backend_response {\n  if (obj_stale.hits > 0) { return (merge); }\n}')).toEqual([
    '3: vcl-return-action: return(merge) is not valid in vcl_backend_response. Valid actions: fail, abandon, deliver, retry, pass, error.',
    '3: vcl-variable-context: obj_stale.hits is not available in vcl_backend_response.',
  ]);
  expect(validate('sub vcl_backend_refresh {\n  set obj_stale.ttl = 1s;\n  set beresp.was_304 = false;\n}')).toEqual([
    '3: vcl-read-only: obj_stale.ttl is read-only and cannot be assigned.',
    '4: vcl-read-only: beresp.was_304 is read-only and cannot be assigned.',
  ]);
});

test('describes the subroutine and obj_stale on hover', () => {
  expect(hoverMarkdown('vcl_backend_refresh', '', 'vinyl-9.1')).toContain('Allowed returns: `merge`, `obj_stale`, `beresp`, `fail`, `abandon`, `retry`, `error`.');
  expect(hoverMarkdown('vcl_backend_refresh', '', 'varnish-7.7')).toContain('Requires Varnish Cache 8.0.');
  expect(hoverMarkdown('obj_stale.is_valid', '')).toContain('Read-only in: vcl_backend_refresh.');
});

test.each([
  ['varnish-4.0', 'fetch', []],
  ['varnish-4.1', 'fetch', []],
  ['varnish-4.1', 'miss', []],
  ['varnish-4.0', 'miss', ['3: vcl-return-action: return(miss) is not valid in vcl_hit. Valid actions: synth, restart, pass, fetch, deliver.']],
  ['varnish-7.7', 'miss', ['3: vcl-return-action: return(miss) is not valid in vcl_hit. Valid actions: fail, synth, restart, pass, deliver.']],
  ['varnish-7.7', 'fetch', ['3: vcl-return-action: return(fetch) is not valid in vcl_hit. Valid actions: fail, synth, restart, pass, deliver.']],
  ['vinyl-9.1', 'miss', ['3: vcl-return-action: return(miss) is not valid in vcl_hit. Valid actions: fail, synth, restart, pass, deliver.']],
])('on %s, return (%s) in vcl_hit gives %j', (target, action, expected) => {
  expect(validate(`sub vcl_hit {\n  return (${action});\n}`, target)).toEqual(expected);
});

test('checks return actions in built-in helper subroutines against their state', () => {
  expect(validate('sub vcl_req_host {\n  return (lookup);\n}', 'varnish-7.7')).toEqual([
    '3: vcl-return-action: return(lookup) is not valid in vcl_req_host. Valid actions: fail, synth, restart, pass, pipe, hash, purge, vcl.',
  ]);
});

test('accepts the VCL 4.0 and 4.1 actions that later releases removed or added', () => {
  expect(validate('sub vcl_recv {\n  return (vcl(label));\n}', 'varnish-4.1')).toEqual([
    '3: vcl-return-action: return(vcl) is not valid in vcl_recv. Valid actions: synth, pass, pipe, hash, purge.',
  ]);
  expect(validate('sub vcl_backend_error {\n  return (abandon);\n}', 'varnish-4.1')).toEqual([]);
});
