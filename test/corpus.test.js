const fs = require('node:fs');
const path = require('node:path');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { defaults } = require('../server/out/model.js');
const { validateVclDocument } = require('../server/out/validation.js');

const corpusRoot = path.join(__dirname, 'fixtures', 'corpus', 'varnish-cache');
const fixtures = fs.readdirSync(corpusRoot).filter((name) => name.endsWith('.vcl')).sort();
// The commit predates Varnish Cache 8.0.0 but already has vcl_backend_refresh.
const varnishSettings = { ...defaults, target: 'varnish-8.0', upgradeChecks: false };

test('validates 100 upstream VCL programs without errors or warnings', () => {
  expect(fixtures).toHaveLength(100);
  for (const name of fixtures) {
    const text = fs.readFileSync(path.join(corpusRoot, name), 'utf8');
    const document = TextDocument.create(`file:///corpus/${encodeURIComponent(name)}`, 'vcl', 1, text);
    const diagnostics = validateVclDocument(document, varnishSettings);
    expect(diagnostics.filter((diagnostic) => diagnostic.severity <= 2)).toEqual([]);
  }
});

test('validates more than 5,000 lines in under one second', () => {
  const assignments = Array.from({ length: 5_100 }, (_, index) => `  set req.http.X-GMM-${index} = "value";`).join('\n');
  const text = `vcl 4.1;\nsub vcl_recv {\n${assignments}\n  return (hash);\n}\n`;
  const document = TextDocument.create('file:///corpus/large.vcl', 'vcl', 1, text);
  const started = performance.now();
  const diagnostics = validateVclDocument(document, varnishSettings);

  expect(text.split('\n').length).toBeGreaterThan(5_000);
  expect(diagnostics).toEqual([]);
  expect(performance.now() - started).toBeLessThan(1_000);
});

const vmodRoot = path.join(__dirname, 'fixtures', 'corpus', 'vinyl-cache-vmods');
const vmodFixtures = fs.readdirSync(vmodRoot).filter((name) => name.endsWith('.vcl')).sort();

test.each(['varnish-9.1', 'vinyl-9.1'])('validates 135 upstream programs that use bundled VMODs without any diagnostic on %s', (target) => {
  expect(vmodFixtures).toHaveLength(135);
  for (const name of vmodFixtures) {
    const text = fs.readFileSync(path.join(vmodRoot, name), 'utf8');
    const document = TextDocument.create(`file:///corpus/${encodeURIComponent(name)}`, 'vcl', 1, text);
    expect({ name, diagnostics: validateVclDocument(document, { ...defaults, target }) }).toEqual({ name, diagnostics: [] });
  }
});
