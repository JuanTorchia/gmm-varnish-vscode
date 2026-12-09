const assert = require('node:assert/strict');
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

suite('VCL Config extension', () => {
  test('starts the bundled language server and analyzes a valid VCL file', async () => {
    const document = await vscode.workspace.openTextDocument(path.resolve(__dirname, '../../fixtures/integration/default.vcl'));
    await vscode.window.showTextDocument(document);
    const symbols = await waitFor(
      () => vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', document.uri),
      (items) => Array.isArray(items) && items.some((item) => item.name === 'vcl_recv'),
    );
    assert.ok(symbols.some((item) => item.name === 'default'));
    const diagnostics = await waitFor(
      () => vscode.languages.getDiagnostics(document.uri),
      (items) => Array.isArray(items),
    );
    assert.deepEqual(diagnostics.filter((diagnostic) => diagnostic.severity <= vscode.DiagnosticSeverity.Warning), []);
  });
});
