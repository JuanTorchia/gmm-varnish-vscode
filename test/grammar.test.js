const fs = require('node:fs');
const path = require('node:path');
const vsctm = require('vscode-textmate');
const oniguruma = require('vscode-oniguruma');

let grammar;

beforeAll(async () => {
  const wasm = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm'));
  await oniguruma.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));
  const registry = new vsctm.Registry({
    onigLib: Promise.resolve({ createOnigScanner: (sources) => new oniguruma.OnigScanner(sources), createOnigString: (text) => new oniguruma.OnigString(text) }),
    loadGrammar: async (scopeName) => scopeName === 'source.vcl'
      ? vsctm.parseRawGrammar(fs.readFileSync(path.join(__dirname, '..', 'syntaxes', 'vcl.tmLanguage.json'), 'utf8'), 'vcl.tmLanguage.json')
      : null,
  });
  grammar = await registry.loadGrammar('source.vcl');
});

/** The tokens of each line, merging neighbours with the same scopes, as [text, scopes below source.vcl]. */
function tokenize(source) {
  let stack = vsctm.INITIAL;
  const tokens = [];
  for (const line of source.split('\n')) {
    const result = grammar.tokenizeLine(line, stack);
    let previous;
    for (const token of result.tokens) {
      const text = line.slice(token.startIndex, token.endIndex);
      const scope = token.scopes.slice(1).join(' ') || 'source.vcl';
      if (previous?.[1] === scope) previous[0] += text;
      else tokens.push(previous = [text, scope]);
    }
    stack = result.ruleStack;
  }
  return tokens.map(([text, scope]) => [text.trim(), scope]).filter(([text]) => text);
}

const scopeOf = (tokens, text) => tokens.find(([value]) => value === text)?.[1];

test('a // comment with a double quote does not open a string for the rest of the file', () => {
  const tokens = tokenize('// don\'t cache "admin\nsub vcl_recv {\n  return (pass);\n}');
  expect(tokens[0]).toEqual(['// don\'t cache "admin', 'comment.line.double-slash.vcl']);
  expect(scopeOf(tokens, 'sub')).toBe('keyword.declaration.vcl');
  expect(scopeOf(tokens, 'return')).toBe('keyword.control.vcl');
});

test('a plain string ends at the end of its line', () => {
  const tokens = tokenize('set req.http.x = "open\nset req.url = "/";');
  expect(scopeOf(tokens, '"open')).toBe('string.quoted.double.vcl');
  expect(tokens.filter(([, scope]) => scope === 'keyword.control.vcl').map(([text]) => text)).toEqual(['set', 'set']);
});

test('long strings {"..."} span lines and keep inner double quotes', () => {
  const tokens = tokenize('synthetic({"<a href="/x">\n<p class="y">hi</p>"});\nreturn (deliver);');
  expect(scopeOf(tokens, '{"<a href="/x">')).toBe('string.quoted.other.long.vcl');
  expect(scopeOf(tokens, '<p class="y">hi</p>"}')).toBe('string.quoted.other.long.vcl');
  expect(scopeOf(tokens, 'return')).toBe('keyword.control.vcl');
});

test('triple-quoted strings span lines', () => {
  const tokens = tokenize('synthetic("""say "hi"\nbye""");\nreturn (deliver);');
  expect(scopeOf(tokens, '"""say "hi"')).toBe('string.quoted.triple.vcl');
  expect(scopeOf(tokens, 'bye"""')).toBe('string.quoted.triple.vcl');
  expect(scopeOf(tokens, 'return')).toBe('keyword.control.vcl');
});

test('backslashes are not escapes in VCL strings', () => {
  const tokens = tokenize('if (req.url ~ "\\.php$") { return (pass); }');
  expect(scopeOf(tokens, '"\\.php$"')).toBe('string.quoted.double.vcl');
  expect(scopeOf(tokens, 'return')).toBe('keyword.control.vcl');
});

test('inline C blocks C{ }C are embedded and do not leak strings or comments', () => {
  const tokens = tokenize('C{\n  #include <stdio.h>\n  char *s = "x;\n}C\nsub vcl_recv { return (pass); }');
  expect(tokens[0]).toEqual(['C{', 'meta.embedded.block.c punctuation.section.embedded.begin.vcl']);
  expect(scopeOf(tokens, '}C')).toBe('meta.embedded.block.c punctuation.section.embedded.end.vcl');
  expect(scopeOf(tokens, 'sub')).toBe('keyword.declaration.vcl');
});

test('durations in weeks and years and sizes in terabytes are numbers', () => {
  const tokens = tokenize('set beresp.ttl = 1w;\nset beresp.grace = 1y;\nset x = 2TB;');
  expect(['1w', '1y', '2TB'].map((text) => scopeOf(tokens, text))).toEqual(Array(3).fill('constant.numeric.vcl'));
});

test('highlights the obj_stale variables of vcl_backend_refresh', () => {
  const tokens = tokenize('if (obj_stale.is_valid && obj_stale.http.ETag) { return (merge); }');
  expect(scopeOf(tokens, 'obj_stale.is_valid')).toBe('variable.language.vcl');
  expect(scopeOf(tokens, 'obj_stale.http.ETag')).toBe('variable.language.vcl');
});
