const path = require('node:path');
const { runTests } = require('@vscode/test-electron');

async function main() {
  await runTests({
    version: process.env.VSCODE_VERSION || 'stable',
    extensionDevelopmentPath: path.resolve(__dirname, '../..'),
    extensionTestsPath: path.resolve(__dirname, 'suite/index.js'),
    launchArgs: [path.resolve(__dirname, 'workspace.code-workspace'), '--disable-extensions', '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes'],
  });
}

main().catch((error) => {
  console.error('Integration tests failed:', error);
  process.exit(1);
});
