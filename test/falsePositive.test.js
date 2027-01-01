const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createProtocolConnection, StreamMessageReader, StreamMessageWriter } = require('vscode-languageserver/node');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { falsePositiveIssueUrl, falsePositiveReports } = require('../server/out/falsePositive.js');
const { defaults, targetNames, targets } = require('../server/out/model.js');
const { ruleIds, validateVclDocument } = require('../server/out/validation.js');

const root = path.join(__dirname, '..');
const uri = 'file:///home/someone/private-shop/default.vcl';
const text = `vcl 4.1;
backend web { .host = "intranet.corp.example"; }
backend secret_backend { .host = "10.1.2.3"; }
sub vcl_recv { set req.http.x-token = beresp.http.secret-header; }
sub vcl_synth { synthetic("secret-body"); }
`;
const secrets = /intranet|10\.1\.2\.3|secret|token|private-shop|someone/;
const diagnostics = validateVclDocument(TextDocument.create(uri, 'vcl', 1, text), { ...defaults, target: 'varnish-9.1' });
const rulesOf = (actions) => actions.map((action) => action.command.arguments[0]);
const paramsOf = (url) => Object.fromEntries(new URL(url).searchParams);

test('offers one report per rule, never preferred, with only the rule ID', () => {
  expect(JSON.stringify(diagnostics)).toMatch(secrets);
  const actions = falsePositiveReports({ diagnostics: [...diagnostics, ...diagnostics] });
  expect(rulesOf(actions).sort()).toEqual(['vcl-removed-function', 'vcl-unused-backend', 'vcl-variable-context']);
  for (const action of actions) {
    const rule = action.command.arguments[0];
    expect(action).toEqual({
      title: `Report false positive (${rule})`,
      kind: 'quickfix',
      diagnostics: expect.any(Array),
      command: { title: `Report false positive (${rule})`, command: 'vcl.reportFalsePositive', arguments: [rule] },
    });
    expect(action.diagnostics).toHaveLength(2);
  }
});

test('ignores diagnostics of other extensions and unknown codes', () => {
  const [own] = diagnostics;
  expect(falsePositiveReports({ diagnostics: [{ ...own, source: 'other' }, { ...own, code: 'secret.example' }, { ...own, code: undefined }] })).toEqual([]);
});

test('is left out of code actions on save and of requests for other kinds', () => {
  const [invoked, automatic] = [1, 2];
  const offered = (context) => falsePositiveReports({ diagnostics, ...context }).length > 0;
  expect(offered({ triggerKind: automatic })).toBe(true);
  expect(offered({ only: ['quickfix'], triggerKind: invoked })).toBe(true);
  expect(offered({ only: ['quickfix'], triggerKind: automatic })).toBe(false);
  expect(offered({ only: ['refactor'], triggerKind: invoked })).toBe(false);
});

test('links to the form with only the rule and the two versions', () => {
  for (const rule of ruleIds) for (const target of targets) {
    const url = new URL(falsePositiveIssueUrl(rule, '1.2.3', target));
    expect(url.origin + url.pathname).toBe('https://github.com/JuanTorchia/gmm-varnish-vscode/issues/new');
    expect(paramsOf(url)).toEqual({ template: 'false_positive.yml', rule, 'extension-version': '1.2.3', target: targetNames[target] });
  }
});

test('sends no value that is not a rule or a target of this linter', () => {
  for (const value of ['/etc/varnish/default.vcl', 'vcl-parse&body=x', undefined, ['vcl-parse']]) expect(falsePositiveIssueUrl(value, '1.2.3', 'vinyl-9.0')).toBeUndefined();
  expect(paramsOf(falsePositiveIssueUrl('vcl-parse', '1.2.3', 'cache01.corp.example'))).toEqual({ template: 'false_positive.yml', rule: 'vcl-parse', 'extension-version': '1.2.3' });
});

test('prefills fields that exist in the issue form', () => {
  const form = fs.readFileSync(path.join(root, '.github/ISSUE_TEMPLATE/false_positive.yml'), 'utf8');
  const ids = Array.from(form.matchAll(/^ {4}id: (.+)$/gm), (match) => match[1]);
  expect(ids).toEqual(expect.arrayContaining(Object.keys(paramsOf(falsePositiveIssueUrl('vcl-parse', '1.2.3', 'vinyl-9.0'))).filter((key) => key !== 'template')));
});

describe('over LSP, with the bundled server', () => {
  let bundle;
  let server;
  let connection;
  beforeAll(() => {
    bundle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vcl-server-')), 'server.js');
    execFileSync(process.execPath, [path.join(root, 'scripts/build-server.cjs'), bundle], { stdio: 'pipe' });
  }, 60_000);
  afterEach(() => { connection.dispose(); server.kill(); });
  afterAll(() => fs.rmSync(path.dirname(bundle), { recursive: true, force: true }));

  async function start(showDocument) {
    const opened = [];
    server = spawn(process.execPath, [bundle, '--stdio'], { stdio: ['pipe', 'pipe', 'inherit'] });
    connection = createProtocolConnection(new StreamMessageReader(server.stdout), new StreamMessageWriter(server.stdin));
    const published = new Promise((resolve) => connection.onNotification('textDocument/publishDiagnostics', (params) => {
      const removed = params.diagnostics.filter(({ code }) => code === 'vcl-removed-function');
      if (removed.length) resolve(removed);
    }));
    connection.onRequest('workspace/configuration', () => [{ target: 'varnish-9.1' }]);
    connection.onRequest('window/showDocument', (params) => { opened.push(params); return { success: true }; });
    connection.onRequest('client/registerCapability', () => null);
    connection.listen();
    const { capabilities } = await connection.sendRequest('initialize', { processId: process.pid, rootUri: null, capabilities: { workspace: { configuration: true }, window: { showDocument: { support: showDocument } } } });
    await connection.sendNotification('initialized', {});
    await connection.sendNotification('textDocument/didOpen', { textDocument: { uri, languageId: 'vcl', version: 1, text } });
    const removed = await published;
    const actions = await connection.sendRequest('textDocument/codeAction', { textDocument: { uri }, range: removed[0].range, context: { diagnostics: removed } });
    return { commands: capabilities.executeCommandProvider?.commands, actions, opened };
  }
  const fix = ['Replace synthetic() with set resp.body += "..."', true];

  test('comes after the fix and opens the form', async () => {
    const { commands, actions, opened } = await start(true);
    expect(commands).toEqual(['vcl.reportFalsePositive']);
    expect(actions.map(({ title, isPreferred }) => [title, isPreferred])).toEqual([fix, ['Report false positive (vcl-removed-function)', undefined]]);
    await connection.sendRequest('workspace/executeCommand', { command: 'vcl.reportFalsePositive', arguments: [uri] });
    await connection.sendRequest('workspace/executeCommand', actions[1].command);
    expect(opened).toEqual([{ uri: expect.any(String), external: true }]);
    expect(paramsOf(opened[0].uri)).toEqual({ template: 'false_positive.yml', rule: 'vcl-removed-function', 'extension-version': require('../package.json').version, target: 'Varnish Cache 9.1' });
  }, 30_000);

  test('is not offered to clients that cannot open a browser', async () => {
    const { commands, actions } = await start(false);
    expect(commands).toBeUndefined();
    expect(actions.map(({ title, isPreferred }) => [title, isPreferred])).toEqual([fix]);
  }, 30_000);
});
