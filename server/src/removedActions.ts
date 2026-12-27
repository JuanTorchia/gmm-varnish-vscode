import { CodeAction, CodeActionKind, Diagnostic, Range, TextEdit } from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';
import { cache91, stateOf, Target, targets } from './model';
import { tokenize } from './tokenizer';

/** Built-in VCL actions that a later release removed. */
export const removedActions: Record<string, { removedIn: readonly Target[] }> = {
  synthetic: { removedIn: cache91 },
};

const bodyVariables: Record<string, string> = { vcl_synth: 'resp.body', vcl_backend_error: 'beresp.body' };

export interface RemovedActionCall { name: string; start: number; sub?: string; argument?: { start: number; end: number; close: number } }

/** The source with the contents of strings, comments and inline C blanked, at the same offsets and line breaks. */
export function maskLiterals(text: string): string {
  let masked = '';
  let position = 0;
  for (const token of tokenize(text)) {
    if (token.kind === 'open' || token.kind === 'close') continue;
    masked += text.slice(position, token.start) + text.slice(token.start, token.end).replace(/[^\r\n]/g, ' ');
    position = token.end;
  }
  return masked + text.slice(position);
}

export function findRemovedActions(text: string): RemovedActionCall[] {
  const code = maskLiterals(text);
  const subs = Array.from(code.matchAll(/\bsub\s+([A-Za-z_][\w-]*)\s*\{/g));
  return Array.from(code.matchAll(new RegExp(`(?<![\\w.-])(${Object.keys(removedActions).join('|')})\\s*\\(`, 'g')), (match) => ({
    name: match[1],
    start: match.index,
    sub: subs.filter((sub) => sub.index < match.index).pop()?.[1],
    argument: argumentAt(text, code, match.index + match[0].length),
  }));
}

/** The body variables that can replace the call: both in a custom subroutine, which either state may call. */
export function replacementVariables(sub: string | undefined): string[] {
  if (sub && bodyVariables[sub]) return [bodyVariables[sub]];
  return sub && stateOf(sub, targets[targets.length - 1]) ? [] : Object.values(bodyVariables);
}

export function removedActionReplacement(sub: string | undefined): string {
  if (sub && bodyVariables[sub]) return `set ${bodyVariables[sub]} += "..."`;
  return Object.entries(bodyVariables).map(([state, variable]) => `set ${variable} += "..." in ${state}`).join(' or ');
}

export function removedActionFixes(document: TextDocument, diagnostics: Diagnostic[]): CodeAction[] {
  const reported = diagnostics.filter((diagnostic) => diagnostic.code === 'vcl-removed-function');
  if (!reported.length) return [];
  const calls = findRemovedActions(document.getText());
  return reported.flatMap((diagnostic) => {
    const call = calls.find(({ start }) => start === document.offsetAt(diagnostic.range.start));
    if (!call?.argument) return [];
    const { start, end, close } = call.argument;
    const range = (from: number, to: number): Range => Range.create(document.positionAt(from), document.positionAt(to));
    const variables = replacementVariables(call.sub);
    return variables.map((variable): CodeAction => ({
      title: `Replace ${call.name}() with set ${variable} += "..."`,
      kind: CodeActionKind.QuickFix,
      diagnostics: [diagnostic],
      isPreferred: variables.length === 1,
      edit: { changes: { [document.uri]: [TextEdit.replace(range(call.start, start), `set ${variable} += `), TextEdit.del(range(end, close + 1))] } },
    }));
  });
}

function argumentAt(text: string, code: string, open: number): RemovedActionCall['argument'] {
  let depth = 1;
  let close = open;
  for (; close < code.length; close++) {
    if (code[close] === '(') depth++;
    else if (code[close] === ')' && --depth === 0) break;
    else if (code[close] === ';') return undefined;
  }
  if (depth > 0) return undefined;
  const argument = text.slice(open, close);
  const start = open + argument.length - argument.trimStart().length;
  const trimmedEnd = open + argument.trimEnd().length;
  // The line break that ends a trailing line comment has to stay, or the comment would swallow the semicolon.
  const endsInComment = tokenize(argument).some((token) => token.kind === 'comment' && open + token.end >= trimmedEnd);
  return { start, end: endsInComment ? close : trimmedEnd, close };
}
