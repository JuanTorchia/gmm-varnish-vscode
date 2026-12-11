const fs = require('node:fs');
const path = require('node:path');
const { formatVcl } = require('../server/out/formatter.js');

const corpusRoot = path.join(__dirname, 'fixtures', 'corpus');
const corpus = ['varnish-cache', 'vinyl-cache-vmods'].flatMap((dir) =>
  fs.readdirSync(path.join(corpusRoot, dir)).filter((name) => name.endsWith('.vcl')).map((name) => path.join(corpusRoot, dir, name)));
const longStrings = (text) => Array.from(text.matchAll(/\{"[\s\S]*?"\}|"""[\s\S]*?"""|C\{[\s\S]*?\}C/g), (match) => match[0]);

test('formats every upstream corpus program idempotently', () => {
  expect(corpus.length).toBe(235);
  for (const file of corpus) {
    const once = formatVcl(fs.readFileSync(file, 'utf8'));
    expect({ file, twice: formatVcl(once) }).toEqual({ file, twice: once });
    expect(once).toMatch(/[^\n]\n$/);
  }
});

test('keeps long strings and inline C of the corpus byte for byte', () => {
  const withLongStrings = corpus.map((file) => fs.readFileSync(file, 'utf8')).filter((text) => longStrings(text).length > 0);
  expect(withLongStrings.length).toBeGreaterThan(0);
  for (const text of withLongStrings) expect(longStrings(formatVcl(text))).toEqual(longStrings(text));
});

test('ends with exactly one line break on repeated formatting', () => {
  const text = 'vcl 4.1;\nsub vcl_recv {\nreturn (hash);\n}\n';
  expect(formatVcl(text)).toBe('vcl 4.1;\nsub vcl_recv {\n    return (hash);\n}\n');
  expect(formatVcl(formatVcl(text))).toBe(formatVcl(text));
  expect(formatVcl('}\n\n\n')).toBe('}\n');
  expect(formatVcl('')).toBe('');
});

test('does not re-indent, trim or collapse the request of a probe', () => {
  const request = '{"GET /health HTTP/1.1"\n        "Host: example.com"\n\n\n\n  "Connection: close"   \n"}';
  const text = `vcl 4.1;\nprobe health {\n.request = ${request};\n}\n`;
  const formatted = formatVcl(text);
  expect(formatted).toBe(`vcl 4.1;\nprobe health {\n    .request = ${request};\n}\n`);
  expect(formatVcl(formatted)).toBe(formatted);
});

test('keeps triple-quoted strings and inline C unchanged', () => {
  const text = 'vcl 4.1;\nsub vcl_synth {\nset resp.body = """\n  <p>{</p>\n\n\n\n"""; \nC{\n   int x = 1; {\n}C\n}\n';
  expect(formatVcl(text)).toBe('vcl 4.1;\nsub vcl_synth {\n    set resp.body = """\n  <p>{</p>\n\n\n\n""";\n    C{\n   int x = 1; {\n}C\n}\n');
});

test('ignores braces inside strings', () => {
  const text = 'sub vcl_recv {\nif (req.url ~ "{") {\nset req.http.x = "}}";\n}\nreturn (hash);\n}\n';
  expect(formatVcl(text)).toBe('sub vcl_recv {\n    if (req.url ~ "{") {\n        set req.http.x = "}}";\n    }\n    return (hash);\n}\n');
});

test('ignores braces inside comments', () => {
  const text = 'sub vcl_recv { # {\n// }\n/* { {\n   } */\nreturn (hash);\n}\nsub vcl_deliver {\nreturn (deliver);\n}\n';
  expect(formatVcl(text)).toBe('sub vcl_recv { # {\n    // }\n    /* { {\n   } */\n    return (hash);\n}\nsub vcl_deliver {\n    return (deliver);\n}\n');
});

test('keeps CRLF line endings', () => {
  expect(formatVcl('sub vcl_recv {\r\nreturn (hash);\r\n}\r\n\r\n')).toBe('sub vcl_recv {\r\n    return (hash);\r\n}\r\n');
});
