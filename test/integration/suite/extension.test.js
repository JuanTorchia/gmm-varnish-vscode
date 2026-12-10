const assert = require('node:assert/strict');
const fs = require('node:fs');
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

  test('provides symbols from a documented example', async () => {
    const document = await vscode.workspace.openTextDocument(path.join(examplesRoot, 'reverse-proxy/default.vcl'));
    const symbols = await waitFor(() => vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', document.uri), (items) => Array.isArray(items) && items.some((item) => item.name === 'vcl_recv'));
    assert.ok(symbols.some((item) => item.name === 'origin'));
  });
});
