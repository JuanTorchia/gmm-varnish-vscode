const js = require('@eslint/js');
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');

module.exports = [
  { ignores: ['**/out/**', '**/node_modules/**', '.vscode-test/**'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tsParser, parserOptions: { project: ['./client/tsconfig.json', './server/tsconfig.json'], tsconfigRootDir: __dirname } },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: { ...tsPlugin.configs.recommended.rules, '@typescript-eslint/explicit-function-return-type': 'error' },
  },
  {
    files: ['**/*.{js,cjs}'],
    languageOptions: {
      globals: {
        module: 'readonly', require: 'readonly', __dirname: 'readonly',
        process: 'readonly', console: 'readonly', performance: 'readonly', setTimeout: 'readonly', fetch: 'readonly', URL: 'readonly', AbortSignal: 'readonly',
        test: 'readonly', expect: 'readonly', suite: 'readonly', beforeAll: 'readonly', afterEach: 'readonly', afterAll: 'readonly', describe: 'readonly',
      },
    },
  },
];
