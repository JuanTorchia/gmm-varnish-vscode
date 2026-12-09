const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const readmePath = path.join(root, 'README.md');
const pkg = require(path.join(root, 'package.json'));
const properties = pkg.contributes.configuration.properties;
const cell = (value) => String(value).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const rows = Object.entries(properties).map(([name, setting]) => `| \`${name}\` | \`${cell(JSON.stringify(setting.default))}\` | ${cell(setting.markdownDescription || setting.description)} |`);
const generated = ['<!-- settings:start -->', '| Setting | Default | Purpose |', '| --- | --- | --- |', ...rows, '<!-- settings:end -->'].join('\n');
const original = fs.readFileSync(readmePath, 'utf8');
const normalized = original.replace(/\r\n/g, '\n');
const updated = normalized.replace(/<!-- settings:start -->[\s\S]*?<!-- settings:end -->/, generated);
if (process.argv.includes('--check')) {
  if (updated !== normalized) throw new Error('README settings table is stale; run npm run docs:settings');
} else {
  fs.writeFileSync(readmePath, updated);
}
