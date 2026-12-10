import * as fs from 'fs';
import * as path from 'path';
import {
  CompletionItem,
  CompletionItemKind,
  createConnection,
  DefinitionParams,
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
import { defaults, returnActions, Target, targetAtLeast, targetNames, variableInfo, variables, vmodCatalog, VmodObject, VmodSymbol, vmodSymbol } from './model';
import { validateVclDocument } from './validation';

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments<TextDocument>(TextDocument);
let settings = defaults;
let canConfigure = false;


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
  void connection.sendDiagnostics({ uri: document.uri, diagnostics: validateVclDocument(document, settings) });
}


connection.onCompletion((params: TextDocumentPositionParams): CompletionItem[] => {
  if (!settings.completion) return [];
  const document = documents.get(params.textDocument.uri); if (!document) return [];
  const line = document.getText(Range.create(Position.create(params.position.line, 0), params.position));
  const sub = subAt(document, params.position.line);
  if (/return\s*\(\s*[\w]*$/.test(line) && sub && returnActions[sub]) return returnActions[sub].map(label => item(label, CompletionItemKind.EnumMember, `Valid return action in ${sub}`));
  const member = /(?<![\w.])([A-Za-z_]\w*)\.[\w]*$/.exec(line);
  const module = member && vmodCatalog[member[1]];
  if (module) {
    const available = (symbol: VmodSymbol): boolean => !symbol.removedIn || !targetAtLeast(settings.target, symbol.removedIn);
    return [
      ...Object.entries(module.functions).filter(([, symbol]) => available(symbol)).map(([label, symbol]) => vmodItem(label, CompletionItemKind.Function, symbol)),
      ...Object.entries(module.objects).map(([label, symbol]) => vmodItem(label, CompletionItemKind.Class, symbol)),
    ];
  }
  const object = member && instanceObject(document, member[1]);
  if (object) return Object.entries(object.methods).map(([label, symbol]) => vmodItem(label, CompletionItemKind.Method, symbol));
  const availableVariables = Object.entries(variables).filter(([, info]) => !sub || info.subs === '*' || info.subs.includes(sub)).map(([label, info]) => item(label.replace('.*', ''), CompletionItemKind.Variable, info.doc));
  return [...availableVariables, ...Object.keys(returnActions).map(label => item(label, CompletionItemKind.Method, 'Built-in VCL subroutine')), ...['backend', 'acl', 'sub', 'include', 'import', 'set', 'unset', 'return'].map(label => item(label, CompletionItemKind.Keyword, 'VCL keyword'))];
});

connection.onHover((params: HoverParams): Hover | null => {
  const document = documents.get(params.textDocument.uri); if (!document) return null;
  const word = wordAt(document, params.position);
  const info = variableInfo(word);
  if (info) return { contents: { kind: MarkupKind.Markdown, value: `**${word}**  \n${info.doc}\n\n${info.writable ? 'Read/write' : 'Read-only'}${info.subs === '*' ? ' in all subroutines.' : ` in: ${info.subs.join(', ')}.`}` } };
  if (returnActions[word]) return { contents: { kind: MarkupKind.Markdown, value: `**${word}** — built-in VCL subroutine.\n\nAllowed returns: ${returnActions[word].map(v => `\`${v}\``).join(', ')}.` } };
  const fn = /^([A-Za-z_]\w*)\.(\w+)$/.exec(word);
  const symbol = fn && (vmodSymbol(fn[1], fn[2]) ?? instanceObject(document, fn[1])?.methods[fn[2]]);
  if (symbol) return { contents: { kind: MarkupKind.Markdown, value: vmodMarkdown(symbol) } };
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

function wordAt(document: TextDocument, position: Position): string {
  const offset = document.offsetAt(position); const text = document.getText();
  let start = offset; let end = offset;
  while (start > 0 && /[\w.-]/.test(text[start - 1])) start--;
  while (end < text.length && /[\w.-]/.test(text[end])) end++;
  return text.slice(start, end);
}
/** The VMOD object behind `new <instance> = <module>.<object>(...)`, if declared in this document. */
function instanceObject(document: TextDocument, instance: string): VmodObject | undefined {
  const declaration = new RegExp(`\\bnew\\s+${escapeRegExp(instance)}\\s*=\\s*([A-Za-z_]\\w*)\\.(\\w+)\\s*\\(`).exec(document.getText());
  return declaration ? vmodCatalog[declaration[1]]?.objects[declaration[2]] : undefined;
}

function vmodMarkdown(symbol: VmodSymbol): string {
  const notes = [
    symbol.since && `Requires ${targetNames[symbol.since as Target]}.`,
    symbol.removedIn && `Not available in ${targetNames[symbol.removedIn as Target]} and later.`,
    symbol.restrict && `Restricted to: ${symbol.restrict.join(', ')}.`,
  ].filter(Boolean).join('  \n');
  return `\`\`\`vcl\n${symbol.signature}\n\`\`\`\n\n${symbol.doc}${notes ? `\n\n${notes}` : ''}`;
}

function vmodItem(label: string, kind: CompletionItemKind, symbol: VmodSymbol): CompletionItem {
  return { label, kind, detail: symbol.signature, documentation: { kind: MarkupKind.Markdown, value: vmodMarkdown(symbol) } };
}
function item(label: string, kind: CompletionItemKind, detail: string): CompletionItem { return { label, kind, detail }; }
function fullRange(document: TextDocument): Range { return Range.create(Position.create(0, 0), document.positionAt(document.getText().length)); }
function escapeRegExp(value: string): string { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

documents.listen(connection);
connection.listen();
