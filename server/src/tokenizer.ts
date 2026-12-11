export type TokenKind = 'string' | 'csrc' | 'comment' | 'open' | 'close';

export interface Token { kind: TokenKind; start: number; end: number }

// Same order as the delimited tokens of libvcc (vcc_token.c); only the plain
// string ends at a line break.
const delimiters: readonly { begin: string; end: string; kind: TokenKind; multiline: boolean }[] = [
  { begin: '"""', end: '"""', kind: 'string', multiline: true },
  { begin: '{"', end: '"}', kind: 'string', multiline: true },
  { begin: '"', end: '"', kind: 'string', multiline: false },
  { begin: 'C{', end: '}C', kind: 'csrc', multiline: true },
];

/** Strings, inline C, comments and braces of a VCL source; everything else is skipped. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let p = 0;
  while (p < text.length) {
    const char = text[p];
    if (char === '#' || text.startsWith('//', p)) {
      const end = lineEnd(text, p);
      tokens.push({ kind: 'comment', start: p, end }); p = end; continue;
    }
    if (text.startsWith('/*', p)) {
      const close = text.indexOf('*/', p + 2);
      const end = close < 0 ? text.length : close + 2;
      tokens.push({ kind: 'comment', start: p, end }); p = end; continue;
    }
    const delimiter = delimiters.find((candidate) => text.startsWith(candidate.begin, p));
    if (delimiter) {
      const close = text.indexOf(delimiter.end, p + delimiter.begin.length);
      const limit = delimiter.multiline ? text.length : lineEnd(text, p);
      const end = close < 0 || close >= limit ? limit : close + delimiter.end.length;
      tokens.push({ kind: delimiter.kind, start: p, end }); p = end; continue;
    }
    if (char === '{' || char === '}') { tokens.push({ kind: char === '{' ? 'open' : 'close', start: p, end: p + 1 }); p++; continue; }
    if (/[A-Za-z_]/.test(char)) { while (p < text.length && /[\w-]/.test(text[p])) p++; continue; }
    p++;
  }
  return tokens;
}

function lineEnd(text: string, from: number): number {
  const newline = text.indexOf('\n', from);
  if (newline < 0) return text.length;
  return text[newline - 1] === '\r' && newline - 1 >= from ? newline - 1 : newline;
}
