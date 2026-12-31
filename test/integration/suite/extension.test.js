const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vscode = require('vscode');

async function waitFor(probe, done, timeout = 15_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = await probe();
    if (done(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for the VCL language server');
}

const examplesRoot = path.resolve(__dirname, '../../../examples');
const files = ['reverse-proxy/default.vcl', 'directors/default.vcl', 'includes/default.vcl', 'includes/backends.vcl', 'diagnostics/broken.vcl', 'migration/vinyl-9.vcl', 'completion/starter.vcl'];
function expectedCodes(text) {
  const match = text.match(/^# EXPECT:\s*(.+)$/m);
  return match ? match[1].trim().split(/\s+/).sort() : [];
}

suite('VCL Config extension', () => {
  for (const relativePath of files) {
    test(`opens and analyzes ${relativePath}`, async () => {
      const absolutePath = path.join(examplesRoot, relativePath);
      const document = await vscode.workspace.openTextDocument(absolutePath);
      await vscode.window.showTextDocument(document);
      const expected = expectedCodes(fs.readFileSync(absolutePath, 'utf8'));
      const diagnostics = await waitFor(() => vscode.languages.getDiagnostics(document.uri), (items) => Array.isArray(items) && (expected.length === 0 || items.length > 0));
      const actual = diagnostics.filter((diagnostic) => diagnostic.severity <= vscode.DiagnosticSeverity.Warning).map((diagnostic) => String(diagnostic.code)).sort();
      assert.deepEqual(actual, expected);
    });
  }

  test('applies the Varnish Cache 9.1 target', async () => {
    const config = vscode.workspace.getConfiguration('vcl');
    const original = config.inspect('target').workspaceValue;
    await config.update('target', 'varnish-9.1', vscode.ConfigurationTarget.Workspace);
    try {
      const document = await vscode.workspace.openTextDocument(path.resolve(__dirname, '../../fixtures/varnishd-9/synthetic.vcl'));
      await vscode.window.showTextDocument(document);
      const diagnostics = await waitFor(() => vscode.languages.getDiagnostics(document.uri), (items) => items.length > 0);
      assert.deepEqual(diagnostics.map((diagnostic) => String(diagnostic.code)), ['vcl-removed-function', 'vcl-removed-function']);
      assert.match(diagnostics[0].message, /Varnish Cache 9\.1/);
    } finally {
      await config.update('target', original, vscode.ConfigurationTarget.Workspace);
    }
  });

  test('offers to report a false positive after the fix, with only the rule ID', async () => {
    const config = vscode.workspace.getConfiguration('vcl');
    const original = config.inspect('target').workspaceValue;
    await config.update('target', 'varnish-9.1', vscode.ConfigurationTarget.Workspace);
    try {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vcl-report-')), 'default.vcl');
      fs.writeFileSync(file, 'vcl 4.1;\nsub vcl_synth {\n    synthetic("secret-body");\n}\n');
      const document = await vscode.workspace.openTextDocument(file);
      await vscode.window.showTextDocument(document);
      const [diagnostic] = await waitFor(() => vscode.languages.getDiagnostics(document.uri), (items) => items.length > 0);
      const actions = await vscode.commands.executeCommand('vscode.executeCodeActionProvider', document.uri, diagnostic.range, 'quickfix');
      // VS Code may append its own actions after the ones of the extension.
      assert.deepEqual(actions.slice(0, 2).map((action) => action.title), ['Replace synthetic() with set resp.body += "..."', 'Report false positive (vcl-removed-function)']);
      assert.deepEqual(actions.filter((action) => action.isPreferred), [actions[0]]);
      assert.deepEqual([actions[1].command.command, actions[1].command.arguments], ['vcl.reportFalsePositive', ['vcl-removed-function']]);
      assert.ok((await vscode.commands.getCommands(true)).includes('vcl.reportFalsePositive'));
    } finally {
      await config.update('target', original, vscode.ConfigurationTarget.Workspace);
    }
  });

  test('registers the GitHub links command', async () => {
    assert.ok((await vscode.commands.getCommands(true)).includes('vcl.openGitHub'));
  });

  test('provides symbols from a documented example', async () => {
    const document = await vscode.workspace.openTextDocument(path.join(examplesRoot, 'reverse-proxy/default.vcl'));
    const symbols = await waitFor(() => vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', document.uri), (items) => Array.isArray(items) && items.some((item) => item.name === 'vcl_recv'));
    assert.ok(symbols.some((item) => item.name === 'origin'));
  });

  test('formats idempotently without touching long strings', async () => {
    const request = '{"GET /health HTTP/1.1"\n    "Host: example.com"\n\n\n"}';
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vcl-format-')), 'probe.vcl');
    fs.writeFileSync(file, `vcl 4.1;\nprobe health {\n.request = ${request};\n}\n\n`);
    const document = await vscode.workspace.openTextDocument(file);
    const formatEdits = () => vscode.commands.executeCommand('vscode.executeFormatDocumentProvider', document.uri, { tabSize: 4, insertSpaces: true });
    const edits = await waitFor(formatEdits, (items) => Array.isArray(items) && items.length > 0);
    const edit = new vscode.WorkspaceEdit();
    edit.set(document.uri, edits);
    await vscode.workspace.applyEdit(edit);
    assert.equal(document.getText(), `vcl 4.1;\nprobe health {\n    .request = ${request};\n}\n`);
    assert.equal((await formatEdits() ?? []).length, 0);
  });

  test('formats with tabs when the editor asks for them', async () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vcl-format-')), 'tabs.vcl');
    fs.writeFileSync(file, 'vcl 4.1;\nsub vcl_recv {\n\tif (req.method != "GET" &&\nreq.method != "HEAD") {\n\t\treturn (pass);\n\t}\n}\n');
    const document = await vscode.workspace.openTextDocument(file);
    const edits = await waitFor(() => vscode.commands.executeCommand('vscode.executeFormatDocumentProvider', document.uri, { tabSize: 4, insertSpaces: false }), (items) => Array.isArray(items) && items.length > 0);
    const edit = new vscode.WorkspaceEdit();
    edit.set(document.uri, edits);
    await vscode.workspace.applyEdit(edit);
    assert.equal(document.getText(), 'vcl 4.1;\nsub vcl_recv {\n\tif (req.method != "GET" &&\n\t\treq.method != "HEAD") {\n\t\treturn (pass);\n\t}\n}\n');
  });
});
