import * as fs from 'fs';
import * as path from 'path';
import {
  CompletionItem,
  CompletionItemKind,
  createConnection,
  DefinitionParams,
  Diagnostic,
  DiagnosticSeverity,
  DidChangeConfigurationNotification,
  DocumentFormattingParams,
  DocumentSymbol,
  DocumentSymbolParams,
  Hover,
  HoverParams,
  InitializeParams,
  InitializeResult,
  Location,
  MarkupKind,
  Position,
  ProposedFeatures,
  Range,
  SymbolKind,
  TextDocumentPositionParams,
  TextDocumentSyncKind,
  TextEdit,
} from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';
import { TextDocuments } from 'vscode-languageserver/node';
import { URI } from 'vscode-uri';

type Target = 'varnish-4.0' | 'varnish-4.1' | 'varnish-7.7' | 'vinyl-9.0';
interface Settings { target: Target; validate: boolean; completion: boolean; upgradeChecks: boolean }

const defaults: Settings = { target: 'vinyl-9.0', validate: true, completion: true, upgradeChecks: true };
const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments<TextDocument>(TextDocument);
let settings = defaults;
let canConfigure = false;

const returnActions: Record<string, readonly string[]> = {
  vcl_init: ['ok', 'fail'], vcl_fini: ['ok'],
  vcl_recv: ['hash', 'pass', 'pipe', 'purge', 'synth', 'restart', 'fail'],
  vcl_pipe: ['pipe', 'synth', 'fail'], vcl_pass: ['fetch', 'restart', 'synth', 'fail'],
  vcl_hash: ['lookup'], vcl_purge: ['restart', 'synth'],
  vcl_hit: ['deliver', 'pass', 'restart', 'synth', 'fail'],
  vcl_miss: ['fetch', 'pass', 'restart', 'synth', 'fail'],
  vcl_backend_fetch: ['fetch', 'abandon', 'fail'],
  vcl_backend_response: ['deliver', 'retry', 'abandon', 'fail'],
  vcl_backend_error: ['deliver', 'retry', 'abandon', 'fail'],
  vcl_deliver: ['deliver', 'restart', 'synth', 'fail'], vcl_synth: ['deliver', 'restart', 'fail'],
};

const variables: Record<string, { subs: readonly string[] | '*'; writable: boolean; doc: string }> = {
  'req.url': { subs: ['vcl_recv', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'], writable: true, doc: 'The request URL, including the query string.' },
  'req.method': { subs: ['vcl_recv', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'], writable: true, doc: 'The client request method.' },
  'req.http.*': { subs: ['vcl_recv', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'], writable: true, doc: 'A client request header.' },
  'req.backend_hint': { subs: ['vcl_recv'], writable: true, doc: 'Backend or director selected for this request.' },
  'req.hash_always_miss': { subs: ['vcl_recv'], writable: true, doc: 'Force a cache miss while preserving an existing object.' },
  'req.hash_ignore_busy': { subs: ['vcl_recv'], writable: true, doc: 'Ignore a busy object during lookup.' },
  'req.max_age': { subs: ['vcl_recv'], writable: true, doc: 'Vinyl Cache 9.0 maximum cache-object age accepted by the request.' },
  'req.ttl': { subs: ['vcl_recv'], writable: true, doc: 'Deprecated in Vinyl Cache 9.0; use req.max_age.' },
  'bereq.url': { subs: ['vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'The backend request URL.' },
  'bereq.method': { subs: ['vcl_backend_fetch'], writable: true, doc: 'The backend request method.' },
  'bereq.http.*': { subs: ['vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'A backend request header.' },
  'bereq.retry_connect': { subs: ['vcl_backend_fetch'], writable: true, doc: 'Vinyl Cache 9.0: retry a failed reused backend connection.' },
  'beresp.status': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'The backend response status.' },
  'beresp.http.*': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'A backend response header.' },
  'beresp.ttl': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Object time to live.' },
  'beresp.grace': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Time an expired object may be served while refreshing.' },
  'beresp.keep': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Time an expired object remains available for conditional requests.' },
  'beresp.uncacheable': { subs: ['vcl_backend_response'], writable: true, doc: 'Marks the fetched object as hit-for-miss.' },
  'beresp.storage_hint': { subs: ['vcl_backend_response'], writable: false, doc: 'Removed in Vinyl Cache 9.0.' },
  'resp.status': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'The client response status.' },
  'resp.http.*': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'A client response header.' },
  'obj.hits': { subs: ['vcl_hit', 'vcl_deliver'], writable: false, doc: 'Number of cache hits on the object.' },
  'client.ip': { subs: '*', writable: false, doc: 'Client IP address.' },
  'server.ip': { subs: '*', writable: false, doc: 'Server IP address.' },
  'now': { subs: '*', writable: false, doc: 'Current time.' },
};

const vmods: Record<string, readonly string[]> = {
  std: ['duration', 'integer', 'ip', 'itoa', 'log', 'querysort', 'random', 'real', 'rollback', 'set_ip', 'strlen', 'suffix', 'timestamp', 'tolower', 'toupper', 'healthy', 'port', 'collect', 'rfc_ttl'],
  directors: ['round_robin', 'random', 'hash', 'shard'],
};

connection.onInitialize((params: InitializeParams): InitializeResult => {
  canConfigure = Boolean(params.capabilities.workspace?.configuration);
  return { capabilities: {
    textDocumentSync: TextDocumentSyncKind.Incremental,
    completionProvider: { triggerCharacters: ['.', ' ', '('] },
    hoverProvider: true, definitionProvider: true, documentSymbolProvider: true,
    documentFormattingProvider: true,
  } };
});

connection.onInitialized(() => {
  if (canConfigure) void connection.client.register(DidChangeConfigurationNotification.type, undefined);
  void refreshSettings();
});
connection.onDidChangeConfiguration(() => void refreshSettings().then(() => documents.all().forEach(validate)));
documents.onDidOpen((event) => validate(event.document));
documents.onDidChangeContent((event) => validate(event.document));
documents.onDidClose((event) => void connection.sendDiagnostics({ uri: event.document.uri, diagnostics: [] }));

async function refreshSettings(): Promise<void> {
  if (!canConfigure) return;
  const config = await connection.workspace.getConfiguration('vcl') as Record<string, unknown>;
  settings = {
    target: (config.target as Target) ?? defaults.target,
    validate: config.validate && typeof config.validate === 'object' ? (config.validate as { enable?: boolean }).enable !== false : true,
    completion: config.completion && typeof config.completion === 'object' ? (config.completion as { enable?: boolean }).enable !== false : true,
    upgradeChecks: config.upgradeChecks !== false,
  };
}

function validate(document: TextDocument): void {
  if (!settings.validate) { void connection.sendDiagnostics({ uri: document.uri, diagnostics: [] }); return; }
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
      if (info && currentSub && info.subs !== '*' && !info.subs.includes(currentSub)) {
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
      if (match) { const p = document.positionAt(match.index + match[0].lastIndexOf(backend)); diagnostics.push(diag(p.line, p.character, backend.length, `Backend ${backend} is declared but never selected.`, 'vcl-unused-backend', DiagnosticSeverity.Information)); }
    }
  }
  void connection.sendDiagnostics({ uri: document.uri, diagnostics });
}

connection.onCompletion((params: TextDocumentPositionParams): CompletionItem[] => {
  if (!settings.completion) return [];
  const document = documents.get(params.textDocument.uri); if (!document) return [];
  const line = document.getText(Range.create(Position.create(params.position.line, 0), params.position));
  const sub = subAt(document, params.position.line);
  if (/return\s*\(\s*[\w]*$/.test(line) && sub && returnActions[sub]) return returnActions[sub].map(label => item(label, CompletionItemKind.EnumMember, `Valid return action in ${sub}`));
  if (/\bstd\.[\w]*$/.test(line)) return vmods.std.map(label => item(label, CompletionItemKind.Function, `std.${label}()`));
  if (/\bdirectors\.[\w]*$/.test(line)) return vmods.directors.map(label => item(label, CompletionItemKind.Function, `directors.${label}()`));
  const availableVariables = Object.entries(variables).filter(([, info]) => !sub || info.subs === '*' || info.subs.includes(sub)).map(([label, info]) => item(label.replace('.*', ''), CompletionItemKind.Variable, info.doc));
  return [...availableVariables, ...Object.keys(returnActions).map(label => item(label, CompletionItemKind.Method, 'Built-in VCL subroutine')), ...['backend', 'acl', 'sub', 'include', 'import', 'set', 'unset', 'return'].map(label => item(label, CompletionItemKind.Keyword, 'VCL keyword'))];
});

connection.onHover((params: HoverParams): Hover | null => {
  const document = documents.get(params.textDocument.uri); if (!document) return null;
  const word = wordAt(document, params.position);
  const info = variableInfo(word);
  if (info) return { contents: { kind: MarkupKind.Markdown, value: `**${word}**  \n${info.doc}\n\n${info.writable ? 'Read/write' : 'Read-only'}${info.subs === '*' ? ' in all subroutines.' : ` in: ${info.subs.join(', ')}.`}` } };
  if (returnActions[word]) return { contents: { kind: MarkupKind.Markdown, value: `**${word}** — built-in VCL subroutine.\n\nAllowed returns: ${returnActions[word].map(v => `\`${v}\``).join(', ')}.` } };
  const fn = /^(std|directors)\.([\w]+)$/.exec(word);
  if (fn && vmods[fn[1]].includes(fn[2])) return { contents: { kind: MarkupKind.Markdown, value: `**${word}()** — built-in ${fn[1]} VMOD function.` } };
  return null;
});

connection.onDefinition((params: DefinitionParams): Location | null => {
  const document = documents.get(params.textDocument.uri); if (!document) return null;
  const word = wordAt(document, params.position);
  const text = document.getText();
  const declaration = new RegExp(`\\b(?:backend|acl|sub)\\s+${escapeRegExp(word)}\\b`).exec(text);
  if (declaration) { const start = document.positionAt(declaration.index + declaration[0].lastIndexOf(word)); return Location.create(document.uri, Range.create(start, Position.create(start.line, start.character + word.length))); }
  const line = document.getText(Range.create(Position.create(params.position.line, 0), Position.create(params.position.line + 1, 0)));
  const include = /include\s+"([^"]+)"/.exec(line);
  if (include) {
    const file = path.resolve(path.dirname(URI.parse(document.uri).fsPath), include[1]);
    if (fs.existsSync(file)) return Location.create(URI.file(file).toString(), Range.create(0, 0, 0, 0));
  }
  return null;
});

connection.onDocumentSymbol((params: DocumentSymbolParams): DocumentSymbol[] => {
  const document = documents.get(params.textDocument.uri); if (!document) return [];
  const symbols: DocumentSymbol[] = [];
  for (const match of document.getText().matchAll(/^\s*(sub|backend|acl|probe)\s+([A-Za-z_][\w]*)/gm)) {
    const start = document.positionAt(match.index! + match[0].lastIndexOf(match[2]));
    const range = Range.create(start, Position.create(start.line, start.character + match[2].length));
    symbols.push(DocumentSymbol.create(match[2], match[1], match[1] === 'sub' ? SymbolKind.Method : match[1] === 'acl' ? SymbolKind.Array : SymbolKind.Object, range, range));
  }
  return symbols;
});

connection.onDocumentFormatting((params: DocumentFormattingParams): TextEdit[] => {
  const document = documents.get(params.textDocument.uri); if (!document) return [];
  let depth = 0;
  const indent = ' '.repeat(params.options.tabSize || 4);
  const formatted = document.getText().split(/\r?\n/).map(raw => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('}')) depth = Math.max(0, depth - 1);
    const result = indent.repeat(depth) + trimmed.replace(/\s+$/g, '');
    const opens = (trimmed.match(/\{/g) ?? []).length;
    const closes = (trimmed.match(/\}/g) ?? []).length - (trimmed.startsWith('}') ? 1 : 0);
    depth = Math.max(0, depth + opens - closes);
    return result;
  }).join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
  return formatted === document.getText() ? [] : [TextEdit.replace(fullRange(document), formatted)];
});

function subAt(document: TextDocument, line: number): string | undefined {
  let depth = 0; let current: string | undefined;
  const lines = document.getText().split(/\r?\n/).slice(0, line + 1);
  for (const text of lines) {
    const match = /^\s*sub\s+([A-Za-z_][\w]*)\s*\{/.exec(text); if (match) current = match[1];
    for (const char of text.replace(/#.*$/, '')) { if (char === '{') depth++; if (char === '}') depth--; }
    if (depth <= 0) current = undefined;
  }
  return current;
}

function variableInfo(variable: string): { subs: readonly string[] | '*'; writable: boolean; doc: string } | undefined {
  return variables[variable] ?? variables[variable.replace(/\.http\..+$/, '.http.*')];
}
function wordAt(document: TextDocument, position: Position): string {
  const offset = document.offsetAt(position); const text = document.getText();
  let start = offset; let end = offset;
  while (start > 0 && /[\w.-]/.test(text[start - 1])) start--;
  while (end < text.length && /[\w.-]/.test(text[end])) end++;
  return text.slice(start, end);
}
function diag(line: number, character: number, length: number, message: string, code: string, severity: DiagnosticSeverity = DiagnosticSeverity.Warning): Diagnostic {
  return { range: Range.create(line, Math.max(0, character), line, Math.max(0, character) + Math.max(1, length)), message, code, severity, source: 'VCL Config' };
}
function item(label: string, kind: CompletionItemKind, detail: string): CompletionItem { return { label, kind, detail }; }
function fullRange(document: TextDocument): Range { return Range.create(Position.create(0, 0), document.positionAt(document.getText().length)); }
function escapeRegExp(value: string): string { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

documents.listen(connection);
connection.listen();
