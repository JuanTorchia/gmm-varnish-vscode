import { Token, tokenize } from './tokenizer';

/**
 * Re-indents VCL by brace depth, plus one level while a parenthesis is open.
 * Lines that start inside a multi-line string, inline C block or block comment
 * are kept byte for byte, and the result ends with exactly one line break, so
 * formatting is idempotent.
 */
export function formatVcl(text: string, tabSize = 4, insertSpaces = true): string {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const indent = insertSpaces ? ' '.repeat(tabSize) : '\t';
  const lines: { start: number; end: number }[] = [];
  for (let start = 0; start <= text.length;) {
    const newline = text.indexOf('\n', start);
    const next = newline < 0 ? text.length : newline;
    lines.push({ start, end: next > start && text[next - 1] === '\r' ? next - 1 : next });
    if (newline < 0 || newline + 1 === text.length) break;
    start = newline + 1;
  }

  const tokens = tokenize(text);
  const code = blankNonCode(text, tokens);
  const output: { text: string; blank: boolean }[] = [];
  let depth = 0;
  let parens = 0;
  let index = 0;
  let blankRun = 0;
  for (const line of lines) {
    while (index < tokens.length && tokens[index].end <= line.start) index++;
    const verbatim = index < tokens.length && tokens[index].start < line.start && tokens[index].kind !== 'open' && tokens[index].kind !== 'close';
    let opens = 0; let closes = 0; let leadingClose = false; let openAtEnd = false;
    for (let i = index; i < tokens.length && tokens[i].start < line.end; i++) {
      const token = tokens[i];
      if (token.kind === 'open') opens++;
      if (token.kind === 'close') {
        closes++;
        if (!verbatim && text.slice(line.start, token.start).trim() === '') leadingClose = true;
      }
      if (token.end > line.end) openAtEnd = true;
    }

    const raw = text.slice(line.start, line.end);
    if (verbatim) {
      output.push({ text: openAtEnd ? raw : raw.replace(/\s+$/, ''), blank: false }); blankRun = 0;
    } else {
      const content = openAtEnd ? raw.replace(/^\s+/, '') : raw.trim();
      if (!content) {
        if (++blankRun <= 1) output.push({ text: '', blank: true });
      } else {
        const leadingParens = /^[\s)]*/.exec(raw)![0].replace(/\s/g, '').length;
        const continuation = !leadingClose && parens > leadingParens ? 1 : 0;
        output.push({ text: indent.repeat(Math.max(0, depth - (leadingClose ? 1 : 0)) + continuation) + content, blank: false });
        blankRun = 0;
      }
    }
    depth = Math.max(0, depth + opens - closes);
    for (const char of code.slice(line.start, line.end)) {
      if (char === '(') parens++;
      else if (char === ')') parens = Math.max(0, parens - 1);
      // No VCL expression contains these, so an unclosed parenthesis ends with its statement.
      else if (char === ';' || char === '{' || char === '}') parens = 0;
    }
  }

  while (output.length > 0 && output[output.length - 1].blank) output.pop();
  return output.length === 0 ? '' : output.map((line) => line.text).join(eol) + eol;
}

/** The source with strings, inline C and comments replaced by spaces, at the same offsets. */
function blankNonCode(text: string, tokens: readonly Token[]): string {
  let code = '';
  for (const token of tokens) {
    if (token.kind === 'open' || token.kind === 'close') continue;
    code += text.slice(code.length, token.start) + ' '.repeat(token.end - token.start);
  }
  return code + text.slice(code.length);
}
