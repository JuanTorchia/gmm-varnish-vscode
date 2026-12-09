module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  testPathIgnorePatterns: ['/test/integration/'],
  modulePathIgnorePatterns: ['<rootDir>/.vscode-test/'],
};
