const fs = require('node:fs');
const path = require('node:path');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { defaults, hoverMarkdown, stringCompletions } = require('../server/out/model.js');
const { validateVclDocument } = require('../server/out/validation.js');

const vinyl91 = { ...defaults, target: 'vinyl-9.1' };
const vinyl90 = { ...defaults, target: 'vinyl-9.0' };
const validate = (body, settings = vinyl91) =>
  validateVclDocument(TextDocument.create('file:///test.vcl', 'vcl', 1, `vcl 4.1;\nbackend default { .host = "127.0.0.1"; }\n${body}\n`), settings)
    .map((diagnostic) => `${diagnostic.code}: ${diagnostic.message}`);

const corpusRoot = path.join(__dirname, 'fixtures', 'corpus', 'vinyl-cache-9.1');
const corpus = fs.readdirSync(corpusRoot).filter((name) => name.endsWith('.vcl')).sort();

test.each(['varnish-9.1', 'vinyl-9.1'])('validates 14 upstream programs that use the variables new in 9.1 without any diagnostic on %s', (target) => {
  expect(corpus).toHaveLength(14);
  for (const name of corpus) {
    const text = fs.readFileSync(path.join(corpusRoot, name), 'utf8');
    const document = TextDocument.create(`file:///corpus/${encodeURIComponent(name)}`, 'vcl', 1, text);
    expect({ name, diagnostics: validateVclDocument(document, { ...defaults, target }) }).toEqual({ name, diagnostics: [] });
  }
});

const vinyl91Program = `
sub vcl_recv {
  if (req0.method == "QUERY" || req0.url ~ "^/a" || req0.proto == "HTTP/1.0" || req0.http.Host) { return (pass); }
  ban("obj.hfm == true && obj.hfp == false && obj.uncacheable == true");
}
sub vcl_backend_response {
  set beresp.esi_ignore_https = true;
  set beresp.esi_disable_xml_check = true;
  set beresp.esi_ignore_other_elements = true;
  set beresp.esi_remove_bom = false;
}
sub vcl_beresp_http10 {
  if (beresp.http.Transfer-Encoding) { return (abandon); }
  set beresp.esi_remove_bom = true;
  return (deliver);
}
sub vcl_deliver {
  set resp.esi_include_onerror = true;
  set resp.http.uncacheable = obj.uncacheable;
}
sub vcl_synth {
  set resp.storage = storage.Transient;
  return (deliver);
}`;

test('accepts the Vinyl Cache 9.1 variables, ban variables and vcl_beresp_http10', () => {
  expect(validate(vinyl91Program)).toEqual([]);
});

test('reports the Vinyl Cache 9.1 additions on older targets', () => {
  expect(validate(vinyl91Program, vinyl90)).toEqual([
    'vcl-version: req0.method requires Vinyl Cache 9.1.',
    'vcl-version: req0.url requires Vinyl Cache 9.1.',
    'vcl-version: req0.proto requires Vinyl Cache 9.1.',
    'vcl-version: req0.http.Host requires Vinyl Cache 9.1.',
    'vcl-version: Banning on obj.hfm requires Vinyl Cache 9.1.',
    'vcl-version: Banning on obj.hfp requires Vinyl Cache 9.1.',
    'vcl-version: Banning on obj.uncacheable requires Vinyl Cache 9.1.',
    'vcl-version: beresp.esi_ignore_https requires Vinyl Cache 9.1.',
    'vcl-version: beresp.esi_disable_xml_check requires Vinyl Cache 9.1.',
    'vcl-version: beresp.esi_ignore_other_elements requires Vinyl Cache 9.1.',
    'vcl-version: beresp.esi_remove_bom requires Vinyl Cache 9.1.',
    'vcl-version: beresp.esi_remove_bom requires Vinyl Cache 9.1.',
    'vcl-version: resp.esi_include_onerror requires Vinyl Cache 9.1.',
    'vcl-version: resp.storage requires Vinyl Cache 9.1.',
  ]);
});

test('checks where the Vinyl Cache 9.1 variables are available and writable', () => {
  expect(validate('sub vcl_backend_fetch {\n  set bereq.http.x = req0.url;\n  set beresp.esi_ignore_https = true;\n}')).toEqual([
    'vcl-variable-context: req0.url is not available in vcl_backend_fetch.',
    'vcl-variable-context: beresp.esi_ignore_https is not available in vcl_backend_fetch.',
  ]);
  expect(validate('sub vcl_recv {\n  set req0.url = "/";\n}')).toEqual(['vcl-read-only: req0.url is read-only and cannot be assigned.']);
  expect(validate('sub vcl_deliver {\n  set resp.storage = storage.Transient;\n}')).toEqual(['vcl-variable-context: resp.storage is not available in vcl_deliver.']);
  expect(validate('sub vcl_synth {\n  set resp.esi_include_onerror = true;\n}')).toEqual(['vcl-variable-context: resp.esi_include_onerror is not available in vcl_synth.']);
});

test('validates the return actions of vcl_beresp_http10 like vcl_backend_response', () => {
  expect(validate('sub vcl_beresp_http10 {\n  return (pass(10s));\n}\nsub vcl_backend_response {\n  return (error(503));\n}')).toEqual([]);
  expect(validate('sub vcl_beresp_http10 {\n  return (hash);\n}')).toEqual([
    'vcl-return-action: return(hash) is not valid in vcl_beresp_http10. Valid actions: fail, abandon, deliver, retry, pass, error.',
  ]);
});

test('completes QUERY and the ban variables only on Vinyl Cache 9.1', () => {
  const labels = (line, target) => stringCompletions(line, target)?.map((item) => item.label);
  expect(labels('  if (req.method == "Q', 'vinyl-9.1')).toContain('QUERY');
  expect(labels('  if (req0.method != "', 'vinyl-9.1')).toContain('GET');
  expect(labels('  if (req.method == "', 'vinyl-9.0')).not.toContain('QUERY');
  expect(labels('  ban("obj.', 'vinyl-9.1')).toEqual(['obj.hfm', 'obj.hfp', 'obj.uncacheable']);
  expect(labels('  ban("obj.', 'vinyl-9.0')).toEqual([]);
  expect(stringCompletions('  set req.url = "', 'vinyl-9.1')).toBeUndefined();
});

test('describes the Vinyl Cache 9.1 additions on hover', () => {
  expect(hoverMarkdown('req0.url', '')).toContain('Requires Vinyl Cache 9.1.');
  expect(hoverMarkdown('obj.hfm', 'ban("obj.hfm == true");')).toContain('hit-for-miss');
  expect(hoverMarkdown('obj.uncacheable', '')).toContain('Usable in ban() from Vinyl Cache 9.1.');
  expect(hoverMarkdown('vcl_beresp_http10', '')).toContain('Allowed returns: `fail`, `abandon`, `deliver`, `retry`, `pass`, `error`.');
  expect(hoverMarkdown('QUERY', 'if (req.method == "QUERY") {')).toContain('Requires Vinyl Cache 9.1.');
  expect(hoverMarkdown('QUERY', 'set req.http.x = "QUERY";')).toBeUndefined();
  expect(hoverMarkdown('resp.storage', '')).toContain('Read/write in: vcl_synth.');
});

test('accepts return (vcl(label)) in vcl_recv and return (fail) in vcl_hash and vcl_purge, as the vcl-step reference lists', () => {
  expect(validate('sub vcl_recv {\n  if (req.http.host == "a.example") { return (vcl(label_a)); }\n}')).toEqual([]);
  expect(validate('sub vcl_hash {\n  if (!req.http.host) { return (fail("no host")); }\n  return (lookup);\n}')).toEqual([]);
  expect(validate('sub vcl_purge {\n  return (fail);\n}')).toEqual([]);
  expect(validate('sub vcl_deliver {\n  return (vcl(label_a));\n}')).toEqual([
    'vcl-return-action: return(vcl) is not valid in vcl_deliver. Valid actions: fail, synth, restart, deliver.',
  ]);
});

const removedSynthetic = (replacement) => `vcl-removed-function: synthetic() is not available in Vinyl Cache 9.1; use ${replacement}.`;
const respBody = 'set resp.body += "..."';
const berespBody = 'set beresp.body += "..."';

test('reports synthetic() as an error on Vinyl Cache 9.1 with the body variable of its subroutine', () => {
  const program = 'sub vcl_synth {\n  synthetic("hello");\n  return (deliver);\n}\nsub vcl_backend_error {\n  synthetic("hello");\n  return (deliver);\n}';
  expect(validate(program)).toEqual([removedSynthetic(respBody), removedSynthetic(berespBody)]);
  expect(validate(program, vinyl90)).toEqual([]);
  expect(validate(program, { ...vinyl91, upgradeChecks: false })).toEqual([]);

  const document = TextDocument.create('file:///test.vcl', 'vcl', 1, 'vcl 4.1;\nsub vcl_synth {\n  synthetic("hello");\n}\n');
  expect(validateVclDocument(document, vinyl91)).toMatchObject([
    { severity: 1, range: { start: { line: 2, character: 2 }, end: { line: 2, character: 11 } } },
  ]);
});

test('names both body variables for synthetic() in a custom subroutine', () => {
  expect(validate('sub error_page {\n  synthetic("hello");\n}')).toEqual([
    removedSynthetic('set resp.body += "..." in vcl_synth or set beresp.body += "..." in vcl_backend_error'),
  ]);
});

test('ignores synthetic() in comments, strings and inline C', () => {
  expect(validate('# synthetic("a");\n// synthetic("a");\n/* synthetic("a"); */\nC{ synthetic("a"); }C\nsub vcl_synth {\n  set resp.body = {"\nsynthetic("a");\n"};\n}')).toEqual([]);
});

function fixSynthetic(text) {
  const { removedActionFixes } = require('../server/out/removedActions.js');
  const document = TextDocument.create('file:///test.vcl', 'vcl', 1, `vcl 4.1;\n${text}\n`);
  return removedActionFixes(document, validateVclDocument(document, vinyl91)).map((action) => ({
    title: action.title,
    isPreferred: action.isPreferred,
    text: TextDocument.applyEdits(document, action.edit.changes[document.uri]).slice('vcl 4.1;\n'.length, -1),
  }));
}

test.each([
  ['vcl_synth', 'synthetic("hello");', 'set resp.body += "hello";'],
  ['vcl_backend_error', 'synthetic( "a" + beresp.status ) ;', 'set beresp.body += "a" + beresp.status ;'],
  ['vcl_synth', 'synthetic(regsub(req.url, "\\)", ")") + "(");', 'set resp.body += regsub(req.url, "\\)", ")") + "(";'],
  ['vcl_synth', 'synthetic({"<style>\np { color: red; } # )\n</style>"});', 'set resp.body += {"<style>\np { color: red; } # )\n</style>"};'],
  ['vcl_synth', 'synthetic(\n    "hello"\n  );', 'set resp.body += "hello";'],
  ['vcl_synth', 'synthetic("a" # note )\n  );', 'set resp.body += "a" # note )\n  ;'],
])('replaces synthetic() in %s: %s', (sub, before, after) => {
  const program = (statement) => `sub ${sub} {\n  ${statement}\n}`;
  expect(fixSynthetic(program(before))).toEqual([
    { title: `Replace synthetic() with ${after.slice(0, after.indexOf('+='))}+= "..."`, isPreferred: true, text: program(after) },
  ]);
});

test('offers both replacements in a custom subroutine and none where no body can be set', () => {
  expect(fixSynthetic('sub error_page {\n  synthetic("a");\n}')).toEqual([
    { title: 'Replace synthetic() with set resp.body += "..."', isPreferred: false, text: 'sub error_page {\n  set resp.body += "a";\n}' },
    { title: 'Replace synthetic() with set beresp.body += "..."', isPreferred: false, text: 'sub error_page {\n  set beresp.body += "a";\n}' },
  ]);
  expect(fixSynthetic('sub vcl_recv {\n  synthetic("a");\n}')).toEqual([]);
  expect(fixSynthetic('sub vcl_synth {\n  synthetic("a";\n}')).toEqual([]);
});

test('warns about IPv4 addresses written as IPv6 in ACLs on Vinyl Cache 9.1', () => {
  const program = 'acl internal {\n  "::ffff:10.0.0.1";\n  ! "::FFFF:10.1.0.0"/112; "::10.0.0.2"; # "::ffff:10.0.0.3"\n  "10.0.0.4"; "::1"; "2001:db8::10.0.0.5";\n}\nsub vcl_recv {\n  set req.http.x = "::ffff:10.0.0.6";\n}';
  const warning = (entry, replacement) => `vinyl-9-acl-ipv4-mapped: "${entry}" no longer matches in Vinyl Cache 9.1, which rewrites these addresses to IPv4; use ${replacement}.`;
  expect(validate(program)).toEqual([
    warning('::ffff:10.0.0.1', '"10.0.0.1"'),
    warning('::FFFF:10.1.0.0', '"10.1.0.0"/16'),
    warning('::10.0.0.2', '"10.0.0.2"'),
  ]);
  expect(validate(program, vinyl90)).toEqual([]);
  expect(validate(program, { ...vinyl91, upgradeChecks: false })).toEqual([]);
});
