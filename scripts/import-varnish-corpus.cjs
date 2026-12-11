#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const [sourceRoot, targetRoot, requestedLimit = '100', requiredImports, requiredTerms] = process.argv.slice(2);
if (!sourceRoot || !targetRoot) {
  throw new Error('Usage: node scripts/import-varnish-corpus.cjs <varnish-cache or vinyl-cache checkout> <target> [limit|all] [vmod,vmod,...|-] [term,term,...]');
}
const limit = requestedLimit === 'all' ? Infinity : Number(requestedLimit);
// Optionally keep only programs that import at least one of these VMODs.
const importFilter = requiredImports && requiredImports !== '-' && new Set(requiredImports.split(','));
// Optionally keep only programs that contain at least one of these terms.
const terms = requiredTerms ? requiredTerms.split(',') : [];
const importsWanted = (vcl) => Array.from(vcl.matchAll(/^\s*import\s+(\w+)/gm), (match) => match[1]).some((name) => importFilter.has(name));

function filesBelow(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? filesBelow(target) : entry.name.endsWith('.vtc') ? [target] : [];
  });
}

function closingBrace(source, opening) {
  let depth = 1;
  let quote;
  let longString = false;
  let comment = false;
  for (let index = opening + 1; index < source.length; index += 1) {
    const character = source[index];
    if (comment) {
      if (character === '\n') comment = false;
      continue;
    }
    if (longString) {
      if (character === '"' && source[index + 1] === '}') {
        longString = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (character === '\\') index += 1;
      else if (character === quote) quote = undefined;
      continue;
    }
    if (character === '#') comment = true;
    else if (character === '"' || character === "'") quote = character;
    else if (character === '{' && source[index + 1] === '"') {
      longString = true;
      index += 1;
    } else if (character === '{') depth += 1;
    else if (character === '}' && --depth === 0) return index;
  }
  return -1;
}

const extracted = [];
for (const file of filesBelow(sourceRoot).sort()) {
  const source = fs.readFileSync(file, 'utf8');
  const command = /^\s*(?:varnish|vinyl)\s+\S+\s+[^\n{]*-vcl(?:\+backend)?[^\n{]*\{/gm;
  let match;
  let sequence = 0;
  while ((match = command.exec(source)) && extracted.length < limit) {
    if (match[0].includes('-errvcl')) continue;
    const opening = source.indexOf('{', match.index);
    const closing = closingBrace(source, opening);
    if (closing < 0) continue;
    let vcl = source.slice(opening + 1, closing).trim();
    command.lastIndex = closing + 1;
    if (importFilter && !importsWanted(vcl)) continue;
    if (terms.length > 0 && !terms.some((term) => vcl.includes(term))) continue;
    if (!/^\s*vcl\s+4\.[01]\s*;/m.test(vcl)) vcl = `vcl 4.1;\n\n${vcl}`;
    const relative = path.relative(sourceRoot, file).split(path.sep).join('/');
    const name = `${relative.replace(/[^A-Za-z0-9.-]+/g, '__').replace(/\.vtc$/, '')}__${++sequence}.vcl`;
    extracted.push({ name, source: relative, vcl: `${vcl}\n` });
  }
  if (extracted.length >= limit) break;
}

if (limit !== Infinity && extracted.length !== limit) throw new Error(`Expected ${limit} VCL blocks, found ${extracted.length}`);
fs.mkdirSync(targetRoot, { recursive: true });
for (const fixture of extracted) fs.writeFileSync(path.join(targetRoot, fixture.name), fixture.vcl);
fs.copyFileSync(path.join(sourceRoot, 'LICENSE'), path.join(targetRoot, 'LICENSE'));
fs.writeFileSync(path.join(targetRoot, 'sources.json'), `${JSON.stringify(extracted.map(({ name, source }) => ({ name, source })), null, 2)}\n`);
console.log(`Extracted ${extracted.length} valid VCL blocks into ${targetRoot}.`);
