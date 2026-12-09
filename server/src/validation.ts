import { Diagnostic, DiagnosticSeverity, Range } from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';
import { defaults, returnActions, Settings, variableInfo, vmods } from './model';

export function validateVclDocument(document: TextDocument, settings: Settings = defaults): Diagnostic[] {
  if (!settings.validate) return [];
  const text = document.getText();
  const diagnostics: Diagnostic[] = [];
  const lines = text.split(/\r?\n/);
  let depth = 0;
  let currentSub: string | undefined;
  const imports = new Set<string>();
  const declaredBackends = new Set<string>();
  const usedBackends = new Set<string>();

  lines.forEach((line, lineNumber) => {
    const code = line.replace(/#.*$/, '');
    const sub = /^\s*sub\s+([A-Za-z_][\w]*)\s*\{/.exec(code);
    if (sub) currentSub = sub[1];
    const imported = /^\s*import\s+([A-Za-z_][\w]*)\s*;/.exec(code);
    if (imported) imports.add(imported[1]);
    const backend = /^\s*backend\s+([A-Za-z_][\w]*)/.exec(code);
    if (backend) declaredBackends.add(backend[1]);
    for (const match of code.matchAll(/(?:req\.backend_hint\s*=|return\s*\(\s*pass\s*\(\s*)\s*([A-Za-z_][\w]*)/g)) usedBackends.add(match[1]);

    for (const match of code.matchAll(/return\s*\(\s*([A-Za-z_][\w]*)/g)) {
      if (currentSub && returnActions[currentSub] && !returnActions[currentSub].includes(match[1])) {
        diagnostics.push(diag(lineNumber, match.index! + match[0].lastIndexOf(match[1]), match[1].length, `return(${match[1]}) is not valid in ${currentSub}. Valid actions: ${returnActions[currentSub].join(', ')}.`, 'vcl-return-action'));
      }
    }

    for (const match of code.matchAll(/\b(?:req|bereq|beresp|resp|obj|client|server)\.[A-Za-z_][\w.-]*/g)) {
      const variable = match[0];
      const info = variableInfo(variable);
      if (info && currentSub && returnActions[currentSub] && info.subs !== '*' && !info.subs.includes(currentSub)) {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `${variable} is not available in ${currentSub}.`, 'vcl-variable-context'));
      }
      const mutation = code.slice(0, match.index).match(/\b(set|unset)\s*$/);
      if (mutation && info && !info.writable) {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, `${variable} is read-only and cannot be ${mutation[1] === 'set' ? 'assigned' : 'unset'}.`, 'vcl-read-only'));
      }
      if (settings.target === 'vinyl-9.0' && settings.upgradeChecks && variable === 'beresp.storage_hint') {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, 'beresp.storage_hint was removed in Vinyl Cache 9.0.', 'vinyl-9-removed-variable', DiagnosticSeverity.Error));
      }
      if (settings.target === 'vinyl-9.0' && settings.upgradeChecks && variable === 'req.ttl') {
        diagnostics.push(diag(lineNumber, match.index!, variable.length, 'req.ttl is deprecated in Vinyl Cache 9.0; use req.max_age.', 'vinyl-9-req-max-age', DiagnosticSeverity.Warning));
      }
    }

    for (const match of code.matchAll(/\b(std|directors)\.([A-Za-z_][\w]*)\s*\(/g)) {
      const [, moduleName, functionName] = match;
      if (!imports.has(moduleName)) diagnostics.push(diag(lineNumber, match.index!, moduleName.length, `Import ${moduleName} before calling ${moduleName}.${functionName}().`, 'vcl-vmod-import'));
      else if (!vmods[moduleName].includes(functionName)) diagnostics.push(diag(lineNumber, match.index!, match[0].indexOf(functionName) + functionName.length, `Unknown ${moduleName} VMOD function ${functionName}().`, 'vcl-vmod-function'));
      if (moduleName === 'std' && functionName === 'rfc_ttl' && settings.target !== 'vinyl-9.0') diagnostics.push(diag(lineNumber, match.index!, match[0].length - 1, 'std.rfc_ttl() requires Vinyl Cache 9.0.', 'vcl-version'));
    }

    if (/\breq\.request\b/.test(code)) diagnostics.push(diag(lineNumber, code.indexOf('req.request'), 'req.request'.length, 'req.request is deprecated; use req.method.', 'vcl-deprecated'));
    if (/\bremove\s+(?:req|bereq|beresp|resp)\.http\./.test(code)) {
      const start = code.indexOf('remove');
      diagnostics.push(diag(lineNumber, start, 6, 'The remove statement is obsolete in VCL 4; use unset.', 'vcl-deprecated'));
    }

    for (const char of code) { if (char === '{') depth++; if (char === '}') depth--; }
    if (depth < 0) { diagnostics.push(diag(lineNumber, code.indexOf('}'), 1, 'Unexpected closing brace.', 'vcl-parse', DiagnosticSeverity.Error)); depth = 0; }
    if (currentSub && depth === 0) currentSub = undefined;
  });

  if (depth > 0) diagnostics.push(diag(Math.max(0, lines.length - 1), 0, 1, `${depth} closing brace${depth === 1 ? '' : 's'} missing.`, 'vcl-parse', DiagnosticSeverity.Error));
  if (!/^\s*vcl\s+4\.[01]\s*;/m.test(text)) diagnostics.push(diag(0, 0, Math.min(lines[0]?.length ?? 1, 20), 'Add a VCL version declaration: vcl 4.1;', 'vcl-version-header'));
  for (const backend of declaredBackends) {
    if (backend !== 'default' && !usedBackends.has(backend)) {
      const match = new RegExp(`\\bbackend\\s+${escapeRegExp(backend)}\\b`).exec(text);
      if (match) { const position = document.positionAt(match.index + match[0].lastIndexOf(backend)); diagnostics.push(diag(position.line, position.character, backend.length, `Backend ${backend} is declared but never selected.`, 'vcl-unused-backend', DiagnosticSeverity.Information)); }
    }
  }
  return diagnostics;
}

function diag(line: number, character: number, length: number, message: string, code: string, severity: DiagnosticSeverity = DiagnosticSeverity.Warning): Diagnostic {
  return { range: Range.create(line, Math.max(0, character), line, Math.max(0, character) + Math.max(1, length)), message, code, severity, source: 'VCL Config' };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
