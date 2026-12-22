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

test('indents the lines of a condition split over several lines', () => {
  const text = 'sub vcl_recv {\nif (req.method != "GET" &&\nreq.method != "HEAD" &&\n(req.url ~ "a" ||\nreq.url ~ "b")) {\nreturn (pass);\n}\n}\n';
  const formatted = formatVcl(text);
  expect(formatted).toBe('sub vcl_recv {\n    if (req.method != "GET" &&\n        req.method != "HEAD" &&\n        (req.url ~ "a" ||\n        req.url ~ "b")) {\n        return (pass);\n    }\n}\n');
  expect(formatVcl(formatted)).toBe(formatted);
});

test('indents the arguments of a call split over several lines and aligns its closing parenthesis', () => {
  const text = 'sub vcl_recv {\nset req.url = regsuball(\nreq.url,\nstd.tolower(\n"A"\n),\n""\n);\nreturn (hash);\n}\n';
  expect(formatVcl(text)).toBe('sub vcl_recv {\n    set req.url = regsuball(\n        req.url,\n        std.tolower(\n        "A"\n        ),\n        ""\n    );\n    return (hash);\n}\n');
});

test('ignores parentheses inside strings, comments and inline C', () => {
  const text = 'sub vcl_recv {\nif (req.url ~ "(" && # (\n/* ( */ req.url ~ {"("} && // )\nreq.url ~ """(""") {\nC{ f( }C\nset req.http.x = ")(";\n}\nreturn (hash);\n}\n';
  expect(formatVcl(text)).toBe('sub vcl_recv {\n    if (req.url ~ "(" && # (\n        /* ( */ req.url ~ {"("} && // )\n        req.url ~ """(""") {\n        C{ f( }C\n        set req.http.x = ")(";\n    }\n    return (hash);\n}\n');
});

test('keeps long strings inside an open call byte for byte', () => {
  const text = 'sub vcl_synth {\nsynthetic({"<p>(\n  </p>\n"} +\nresp.reason);\nreturn (deliver);\n}\n';
  expect(formatVcl(text)).toBe('sub vcl_synth {\n    synthetic({"<p>(\n  </p>\n"} +\n        resp.reason);\n    return (deliver);\n}\n');
});

test('does not carry an unclosed parenthesis past its statement', () => {
  const text = 'sub vcl_recv {\nif (req.url ~ "a" {\nset req.url = regsub(req.url, "a", "b";\nreturn (hash);\n}\n}\n';
  expect(formatVcl(text)).toBe('sub vcl_recv {\n    if (req.url ~ "a" {\n        set req.url = regsub(req.url, "a", "b";\n        return (hash);\n    }\n}\n');
});

test('indents with tabs when the editor does not insert spaces', () => {
  const text = 'sub vcl_recv {\n\tif (req.method != "GET" &&\n\t\treq.method != "HEAD") {\n\t\treturn (pass);\n\t}\n}\n';
  expect(formatVcl(text, 4, false)).toBe(text);
  expect(formatVcl(text.replace(/\t/g, '  '), 4, false)).toBe(text);
  expect(formatVcl(text, 2, true)).toBe(text.replace(/\t/g, '  '));
});
