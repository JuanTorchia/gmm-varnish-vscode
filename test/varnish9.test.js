const fs = require('node:fs');
const path = require('node:path');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { builtinSubs, defaults, hoverMarkdown, targets, vmodCatalog } = require('../server/out/model.js');
const { removedActionFixes } = require('../server/out/removedActions.js');
const { validateVclDocument } = require('../server/out/validation.js');

const create = (text) => TextDocument.create('file:///test.vcl', 'vcl', 1, text);
const diagnose = (text, target) => validateVclDocument(create(text), { ...defaults, target });
const validate = (body, target) => diagnose(`vcl 4.1;\n${body}\n`, target).map((diagnostic) => `${diagnostic.code}: ${diagnostic.message}`);

// scripts/check-varnishd.cjs compiles the same programs with the official varnish images.
const root = path.join(__dirname, 'fixtures', 'varnishd-9');
const programs = fs.readdirSync(root).filter((name) => name.endsWith('.vcl')).sort();
test.each(['varnish-9.0', 'varnish-9.1'].flatMap((target) => programs.map((name) => [target, name])))('on %s, reports what varnishd rejects in %s', (target, name) => {
  const text = fs.readFileSync(path.join(root, name), 'utf8');
  const expected = new RegExp(`^# EXPECT ${target}: (.+)$`, 'm').exec(text)?.[1].trim().split(/\s+/) ?? [];
  expect(diagnose(text, target).map((diagnostic) => diagnostic.code).sort()).toEqual(expected.sort());
});

test('replaces synthetic() on Varnish Cache 9.1', () => {
  const document = create('vcl 4.1;\nsub vcl_synth {\n  synthetic("hello");\n}\n');
  const diagnostics = validateVclDocument(document, { ...defaults, target: 'varnish-9.1' });
  expect(diagnostics.map((diagnostic) => diagnostic.message)).toEqual(['synthetic() is not available in Varnish Cache 9.1; use set resp.body += "...".']);
  const [fix] = removedActionFixes(document, diagnostics);
  expect(TextDocument.applyEdits(document, fix.edit.changes[document.uri])).toBe('vcl 4.1;\nsub vcl_synth {\n  set resp.body += "hello";\n}\n');
});

test('names the release of the selected project in upgrade findings', () => {
  const program = 'acl internal {\n  "::ffff:10.0.0.1";\n}\nsub vcl_recv {\n  set req.ttl = 30s;\n}\nsub vcl_backend_response {\n  if (beresp.storage_hint) { return (deliver); }\n}';
  const findings = (project) => [
    `vinyl-9-req-max-age: req.ttl is deprecated in ${project} 9.0; use req.max_age.`,
    `vinyl-9-removed-variable: beresp.storage_hint was removed in ${project} 9.0.`,
    `vinyl-9-acl-ipv4-mapped: "::ffff:10.0.0.1" no longer matches in ${project} 9.1, which rewrites these addresses to IPv4; use "10.0.0.1".`,
  ];
  expect(validate(program, 'varnish-9.1')).toEqual(findings('Varnish Cache'));
  expect(validate(program, 'vinyl-9.1')).toEqual(findings('Vinyl Cache'));
  expect(validate(program, 'varnish-9.0')).toEqual(findings('Varnish Cache').slice(0, 2));
  expect(validate(program, 'varnish-8.0')).toEqual([]);
});

test('names every release that has a newer symbol, or only those of the selected project', () => {
  const program = 'sub vcl_req_range {\n  set req.http.x = req0.url;\n}';
  const required = (releases) => [`vcl-version: vcl_req_range requires ${releases}.`, `vcl-version: req0.url requires ${releases}.`];
  expect(validate(program, 'varnish-8.0')).toEqual(required('Varnish Cache 9.1 or Vinyl Cache 9.1'));
  expect(validate(program, 'varnish-9.0')).toEqual(required('Varnish Cache 9.1'));
  expect(validate(program, 'vinyl-9.0')).toEqual(required('Vinyl Cache 9.1'));
  expect(validate(program, 'vinyl-9.1')).toEqual([]);
});

test('vmod_tls exists only in Varnish Cache 9', () => {
  const program = 'import tls;\nsub vcl_deliver {\n  set resp.http.x = tls.version();\n}';
  for (const target of targets) {
    const required = [`vcl-version: vmod_tls requires Varnish Cache 9.0.`, `vcl-version: tls.version() requires Varnish Cache 9.0.`];
    expect({ target, diagnostics: validate(program, target) }).toEqual({ target, diagnostics: target.startsWith('varnish-9.') ? [] : required });
  }
  expect(Object.keys(vmodCatalog.tls.functions)).toEqual(['alpn', 'authority', 'cert_key', 'cert_sign', 'cipher', 'is_tls', 'ja3', 'version']);
  for (const [name, { doc }] of Object.entries(vmodCatalog.tls.functions)) expect({ name, documented: doc.length > 0 }).toEqual({ name, documented: true });
});

test('Varnish Cache 9 offers its built-in subroutines and describes them for the selected project', () => {
  expect(builtinSubs('varnish-9.1')).toContain('vcl_req_range');
  expect(builtinSubs('varnish-9.0')).not.toContain('vcl_req_range');
  expect(hoverMarkdown('vcl_req_range', '', 'varnish-9.0')).toContain('Requires Varnish Cache 9.1.');
  expect(hoverMarkdown('vcl_req_range', '', 'varnish-9.1')).not.toContain('Requires');
  expect(hoverMarkdown('req0.url', '', 'varnish-9.1')).toContain('Requires Varnish Cache 9.1.');
});

test('the manifest offers every target with its name', () => {
  const { enum: values, enumDescriptions } = require('../package.json').contributes.configuration.properties['vcl.target'];
  const { targetNames } = require('../server/out/model.js');
  expect(values).toEqual([...targets]);
  expect(enumDescriptions).toEqual(targets.map((target) => targetNames[target]));
});
