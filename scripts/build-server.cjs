// Bundles the language server. The extension version is compiled in, because other editors run the bundle without package.json.
const path = require('node:path');
const esbuild = require('esbuild');
const { version } = require('../package.json');

esbuild.buildSync({
  absWorkingDir: path.resolve(__dirname, '..'),
  entryPoints: ['server/src/server.ts'],
  outfile: process.argv[2] ?? 'server/out/server.js',
  bundle: true,
  format: 'cjs',
  platform: 'node',
  define: { EXTENSION_VERSION: JSON.stringify(version) },
  logLevel: 'info',
});
