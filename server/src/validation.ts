import { Diagnostic, DiagnosticSeverity, Range } from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';
import { banVariables, builtinSubs, cache90, cache91, defaults, releaseNames, returnActionsOf, Settings, stateOf, subSince, targetIncludes, targetNames, Target, variableInfo, vmodCatalog, vmodSymbol } from './model';
import { findRemovedActions, maskLiterals, removedActionReplacement, removedActions } from './removedActions';
import { tokenize } from './tokenizer';
import { hasVersionHeader, ProgramContext, referencedNames } from './workspace';

export const diagnosticSource = 'VCL Config';

/** Every rule of the linter: the codes its diagnostics can have. */
export const ruleIds = [
  'vcl-deprecated',
  'vcl-parse',
  'vcl-read-only',
  'vcl-removed-function',
  'vcl-reserved-subroutine',
  'vcl-return-action',
  'vcl-unused-backend',
  'vcl-variable-context',
  'vcl-version',
  'vcl-version-header',
  'vcl-vmod-function',
  'vcl-vmod-import',
  'vinyl-9-acl-ipv4-mapped',
  'vinyl-9-removed-variable',
  'vinyl-9-req-max-age',
] as const;
export type RuleId = typeof ruleIds[number];

const removedFunctionReplacements: Record<string, string> = {
  'std.real2integer': 'std.integer(real=...)',
  'std.real2time': 'std.time(real=...)',
  'std.time2integer': 'std.integer(time=...)',
  'std.time2real': 'std.real(time=...)',
};

/** Without `program`, the document is validated as a complete VCL program on its own. */
export function validateVclDocument(document: TextDocument, settings: Settings = defaults, program?: ProgramContext): Diagnostic[] {
  if (!settings.validate) return [];
  const text = document.getText();
  const diagnostics: Diagnostic[] = [];
  const lines = text.split(/\r?\n/);
  const codeLines = maskLiterals(text).split(/\r?\n/);
  let depth = 0;
  let currentSub: string | undefined;
  const imports = new Set<string>();
  const declaredBackends = new Set<string>();
  const instances = new Set(Array.from(text.matchAll(/\bnew\s+([A-Za-z_]\w*)\s*=/g), (match) => match[1]));
  const upgradeTo90 = settings.upgradeChecks && targetIncludes(settings.target, cache90);
  const reportUnresolved = !program || program.resolved;

  lines.forEach((line, lineNumber) => {
    const code = line.replace(/#.*$/, '');
    const masked = codeLines[lineNumber];
    const sub = /^\s*sub\s+([A-Za-z_][\w]*)\s*\{/.exec(masked);
    if (sub) {
      currentSub = sub[1];
      const reserved = reservedSubroutine(currentSub, settings.target);
      if (reserved) diagnostics.push(diag(lineNumber, masked.indexOf(currentSub, sub[0].indexOf('sub') + 3), currentSub.length, reserved.message, reserved.code));
    }
    const state = currentSub && stateOf(currentSub, settings.target);
    const actions = currentSub && returnActionsOf(currentSub, settings.target);
    const imported = /^\s*import\s+([A-Za-z_][\w]*)\b/.exec(code);
    if (imported) {
      imports.add(imported[1]);
      const since = vmodCatalog[imported[1]]?.since;
      if (since && !targetIncludes(settings.target, since)) diagnostics.push(diag(lineNumber, code.indexOf(imported[1]), imported[1].length, `vmod_${imported[1]} requires ${releaseNames(since, settings.target)}.`, 'vcl-version'));
    }
    const backend = /^\s*backend\s+([A-Za-z_][\w]*)/.exec(code);
    if (backend) declaredBackends.add(backend[1]);

    for (const match of masked.matchAll(/return\s*\(\s*([A-Za-z_][\w]*)/g)) {
      if (actions && !actions.includes(match[1])) {
        diagnostics.push(diag(lineNumber, match.index! + match[0].lastIndexOf(match[1]), match[1].length, `return(${match[1]}) is not valid in ${currentSub}. Valid actions: ${actions.join(', ')}.`, 'vcl-return-action'));
      }
    }

    const codeOutsideStrings = code.replace(/"[^"]*"/g, (literal) => `"${' '.repeat(literal.length - 2)}"`);
    for (const match of codeOutsideStrings.matchAll(/\b(?:req0?|bereq|beresp|resp|obj(?:_stale)?|client|server)\.[A-Za-z_][\w.-]*/g)) {
      const variable = match[0];
      const info = variableInfo(variable);
      if (info?.since && !targetIncludes(settings.target, info.since)) {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `${variable} requires ${releaseNames(info.since, settings.target)}.`, 'vcl-version'));
      }
      if (info && state && info.subs !== '*' && !info.subs.includes(state)) {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `${variable} is not available in ${currentSub}.`, 'vcl-variable-context'));
      }
      const mutation = code.slice(0, match.index).match(/\b(set|unset)\s*$/);
      if (mutation && info && !info.writable) {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `${variable} is read-only and cannot be ${mutation[1] === 'set' ? 'assigned' : 'unset'}.`, 'vcl-read-only'));
      }
      if (upgradeTo90 && variable === 'beresp.storage_hint') {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `beresp.storage_hint was removed in ${releaseNames(cache90, settings.target)}.`, 'vinyl-9-removed-variable', DiagnosticSeverity.Error));
      }
      if (upgradeTo90 && variable === 'req.ttl') {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `req.ttl is deprecated in ${releaseNames(cache90, settings.target)}; use req.max_age.`, 'vinyl-9-req-max-age', DiagnosticSeverity.Warning));
      }
    }

    for (const match of code.matchAll(/(?<![\w.])([A-Za-z_]\w*)\.([A-Za-z_]\w*)\s*\(/g)) {
      const [, moduleName, functionName] = match;
      if (!vmodCatalog[moduleName] || instances.has(moduleName)) continue;
      const name = `${moduleName}.${functionName}`;
      const length = match[0].indexOf(functionName) + functionName.length;
      const symbol = vmodSymbol(moduleName, functionName);
      if (!imports.has(moduleName) && !program?.imports.has(moduleName)) { if (reportUnresolved) diagnostics.push(diag(lineNumber, match.index!, moduleName.length, `Import ${moduleName} before calling ${name}().`, 'vcl-vmod-import')); }
      else if (!symbol) diagnostics.push(diag(lineNumber, match.index!, length, `Unknown ${moduleName} VMOD function ${functionName}().`, 'vcl-vmod-function'));
      else if (symbol.since && !targetIncludes(settings.target, symbol.since)) diagnostics.push(diag(lineNumber, match.index!, length, `${name}() requires ${releaseNames(symbol.since, settings.target)}.`, 'vcl-version'));
      else if (symbol.removedIn && targetIncludes(settings.target, symbol.removedIn) && settings.upgradeChecks) {
        diagnostics.push(removedFunction(lineNumber, match.index!, length, name, settings.target, removedFunctionReplacements[name]));
      }
    }

    for (const ban of code.matchAll(/\bban\s*\(\s*"([^"]*)"/g)) {
      for (const match of ban[1].matchAll(/\bobj\.\w+/g)) {
        const since = banVariables[match[0]]?.since;
        if (since && !targetIncludes(settings.target, since)) diagnostics.push(diag(lineNumber, ban.index! + ban[0].length - ban[1].length + match.index!, match[0].length, `Banning on ${match[0]} requires ${releaseNames(since, settings.target)}.`, 'vcl-version'));
      }
    }

    if (/\breq\.request\b/.test(code)) diagnostics.push(diag(lineNumber, code.indexOf('req.request'), 'req.request'.length, 'req.request is deprecated; use req.method.', 'vcl-deprecated'));
    if (/\bremove\s+(?:req|bereq|beresp|resp)\.http\./.test(code)) {
      const start = code.indexOf('remove');
      diagnostics.push(diag(lineNumber, start, 6, 'The remove statement is obsolete in VCL 4; use unset.', 'vcl-deprecated'));
    }

    for (let index = 0; index < masked.length; index++) {
      if (masked[index] === '{') depth++;
      if (masked[index] === '}' && --depth < 0) { diagnostics.push(diag(lineNumber, index, 1, 'Unexpected closing brace.', 'vcl-parse', DiagnosticSeverity.Error)); depth = 0; }
    }
    if (currentSub && depth === 0) currentSub = undefined;
  });

  if (settings.upgradeChecks && targetIncludes(settings.target, cache91)) diagnostics.push(...mappedAclEntries(document, settings.target));
  if (settings.upgradeChecks && Object.values(removedActions).some(({ removedIn }) => targetIncludes(settings.target, removedIn))) {
    for (const { name, start, sub } of findRemovedActions(text)) {
      if (!targetIncludes(settings.target, removedActions[name].removedIn)) continue;
      const { line, character } = document.positionAt(start);
      diagnostics.push(removedFunction(line, character, name.length, name, settings.target, removedActionReplacement(sub)));
    }
  }

  if (depth > 0) diagnostics.push(diag(Math.max(0, lines.length - 1), 0, 1, `${depth} closing brace${depth === 1 ? '' : 's'} missing.`, 'vcl-parse', DiagnosticSeverity.Error));
  if (!program?.included && !hasVersionHeader(text)) diagnostics.push(diag(0, 0, Math.min(lines[0]?.length ?? 1, 20), 'Add a VCL version declaration: vcl 4.1;', 'vcl-version-header'));
  // Without an explicit selection, requests go to the first declared backend.
  if (!reportUnresolved) return diagnostics;
  const implicitDefaults = program?.implicitDefaults ?? new Set(Array.from(declaredBackends).slice(0, 1));
  const references = referencedNames(text);
  for (const backend of declaredBackends) {
    if (!implicitDefaults.has(backend) && backend !== 'default' && !references.has(backend) && !program?.references.has(backend)) {
      const match = new RegExp(`\\bbackend\\s+${escapeRegExp(backend)}\\b`).exec(text);
      if (match) { const position = document.positionAt(match.index + match[0].lastIndexOf(backend)); diagnostics.push(diag(position.line, position.character, backend.length, `Backend ${backend} is declared but never selected.`, 'vcl-unused-backend', DiagnosticSeverity.Information)); }
    }
  }
  return diagnostics;
}

/** varnishd rejects `sub vcl_*` unless builtin.vcl of the release defines it (lib/libvcc/vcc_parse.c). */
function reservedSubroutine(sub: string, target: Target): { message: string; code: RuleId } | undefined {
  if (!sub.startsWith('vcl_') || stateOf(sub, target)) return undefined;
  const since = subSince(sub);
  if (since.length && !targetIncludes(target, since)) return { message: `${sub} requires ${releaseNames(since, target)}.`, code: 'vcl-version' };
  const suggestion = builtinSubs(target).find((name) => editDistance(sub, name) <= 2);
  return { message: `${sub} is not a built-in subroutine of ${targetNames[target]}; names starting with vcl_ are reserved.${suggestion ? ` Did you mean ${suggestion}?` : ''}`, code: 'vcl-reserved-subroutine' };
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    previous = current;
  }
  return previous[b.length];
}

function removedFunction(line: number, character: number, length: number, name: string, target: Target, replacement?: string): Diagnostic {
  return diag(line, character, length, `${name}() is not available in ${targetNames[target]}${replacement ? `; use ${replacement}` : ''}.`, 'vcl-removed-function', DiagnosticSeverity.Error);
}

/** ACL entries `::<IPv4>` and `::ffff:<IPv4>`: Varnish and Vinyl Cache 9.1 rewrite such client addresses to IPv4 before matching. */
function mappedAclEntries(document: TextDocument, target: Target): Diagnostic[] {
  const text = document.getText();
  const code = maskLiterals(text);
  const acls = Array.from(code.matchAll(/\bacl\s+[A-Za-z_][^{};]*\{[^}]*/g), (match) => ({ start: match.index, end: match.index + match[0].length }));
  if (!acls.length) return [];
  return tokenize(text).flatMap((token) => {
    if (token.kind !== 'string' || !acls.some(({ start, end }) => token.start > start && token.end <= end)) return [];
    const literal = text.slice(token.start, token.end);
    const address = /^"(::(?:ffff:)?(\d+(?:\.\d+){3}))"$/i.exec(literal);
    if (!address) return [];
    const mask = /^\s*\/\s*(\d+)/.exec(code.slice(token.end));
    const prefix = mask ? Number(mask[1]) - 96 : undefined;
    const replacement = prefix === undefined ? `"${address[2]}"` : prefix >= 0 ? `"${address[2]}"/${prefix}` : 'an IPv4 entry';
    const { line, character } = document.positionAt(token.start);
    return [diag(line, character, literal.length, `"${address[1]}" no longer matches in ${releaseNames(cache91, target)}, which rewrites these addresses to IPv4; use ${replacement}.`, 'vinyl-9-acl-ipv4-mapped')];
  });
}

function diag(line: number, character: number, length: number, message: string, code: RuleId, severity: DiagnosticSeverity = DiagnosticSeverity.Warning): Diagnostic {
  return { range: Range.create(line, Math.max(0, character), line, Math.max(0, character) + Math.max(1, length)), message, code, severity, source: diagnosticSource };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
