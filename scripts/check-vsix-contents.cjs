const fs = require('node:fs');
const path = require('node:path');
const { Buffer } = require('node:buffer');

const root = path.resolve(__dirname, '..');
const vsix = fs.readdirSync(root).filter((name) => name.endsWith('.vsix')).sort().at(-1);
if (!vsix) throw new Error('No VSIX found. Run npm run package first.');
const listing = zipEntries(fs.readFileSync(path.join(root, vsix)));
const lower = listing.map((file) => file.toLowerCase());
const required = ['extension/package.json', 'extension/readme.md', 'extension/client/out/extension.js', 'extension/server/out/server.js', 'extension/license.txt'];
for (const file of required) if (!lower.includes(file)) throw new Error(`VSIX is missing ${file}`);
const forbidden = listing.filter((file) => /(?:node_modules|\/src\/|\/test\/|\/scripts\/)/.test(file)
  || (file.startsWith('extension/server/out/') && file !== 'extension/server/out/server.js'));
if (forbidden.length) throw new Error(`VSIX contains development files:\n${forbidden.join('\n')}`);
console.log(`Checked ${vsix}: ${listing.length} files.`);

/** Entry names from the ZIP central directory (no external unzip, which Windows runners lack). */
function zipEntries(zip) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Error('VSIX is not a ZIP archive.');
  const names = [];
  let offset = zip.readUInt32LE(end + 16);
  for (let index = 0; index < zip.readUInt16LE(end + 10); index++) {
    const nameLength = zip.readUInt16LE(offset + 28);
    names.push(zip.toString('utf8', offset + 46, offset + 46 + nameLength));
    offset += 46 + nameLength + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32);
  }
  return names;
}
