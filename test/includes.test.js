const fs = require('node:fs');
const path = require('node:path');
const { TextDocument } = require('vscode-languageserver-textdocument');
const { URI } = require('vscode-uri');
const { defaults } = require('../server/out/model.js');
const { validateVclDocument } = require('../server/out/validation.js');
const { findVclFiles, VclWorkspace } = require('../server/out/workspace.js');

const fixture = path.join(__dirname, 'fixtures', 'includes');

const codes = (workspace, file, text = workspace.text(file)) =>
  validateVclDocument(TextDocument.create(URI.file(file).toString(), 'vcl', 1, text), defaults, workspace.contextFor(file))
    .map((diagnostic) => `${diagnostic.code}: ${diagnostic.message}`);

const ws = (name) => path.resolve('/ws', name);
const inMemory = (files) => {
  const workspace = new VclWorkspace();
  for (const [name, text] of Object.entries(files)) workspace.set(ws(name), text);
  return workspace;
};

test('a program split with include has no diagnostics in the main file or the included files', () => {
  const workspace = new VclWorkspace();
  const files = findVclFiles([fixture]);
  expect(files.map((file) => path.relative(fixture, file)).sort()).toEqual(['backends.vcl', 'default.vcl', path.join('lib', 'normalize.vcl')]);
  for (const file of files) workspace.set(file, fs.readFileSync(file, 'utf8'));
  for (const file of files) expect({ file: path.relative(fixture, file), diagnostics: codes(workspace, file) }).toEqual({ file: path.relative(fixture, file), diagnostics: [] });
});

test('included files still report VMODs that no file of the program imports', () => {
  const workspace = inMemory({
    'default.vcl': 'vcl 4.1;\ninclude "lib.vcl";\n',
    'lib.vcl': 'sub normalize { set req.url = std.tolower(req.url); }\n',
  });
  expect(codes(workspace, ws('lib.vcl'))).toEqual(['vcl-vmod-import: Import std before calling std.tolower().']);
});

test('backends declared in an included file are checked against the whole program', () => {
  const workspace = inMemory({
    'default.vcl': 'vcl 4.1;\ninclude "backends.vcl";\nsub vcl_recv { set req.backend_hint = api; }\n',
    'backends.vcl': 'backend origin { .host = "a"; }\nbackend api { .host = "b"; }\nbackend legacy { .host = "c"; }\n',
  });
  expect(codes(workspace, ws('backends.vcl'))).toEqual(['vcl-unused-backend: Backend legacy is declared but never selected.']);
  expect(codes(workspace, ws('default.vcl'))).toEqual([]);
});

test('the first backend of the program is the implicit default even when the main file declares more after the include', () => {
  const workspace = inMemory({
    'default.vcl': 'vcl 4.1;\ninclude "backends.vcl";\nbackend spare { .host = "b"; }\n',
    'backends.vcl': 'backend origin { .host = "a"; }\n',
  });
  expect(codes(workspace, ws('backends.vcl'))).toEqual([]);
  expect(codes(workspace, ws('default.vcl'))).toEqual(['vcl-unused-backend: Backend spare is declared but never selected.']);
});

test('a fragment whose main file is not in the workspace does not report unresolved references', () => {
  const workspace = inMemory({
    'lib.vcl': 'backend origin { .host = "a"; }\nbackend api { .host = "b"; }\nsub normalize { set req.url = std.tolower(req.url); }\n',
  });
  expect(codes(workspace, ws('lib.vcl'))).toEqual(['vcl-version-header: Add a VCL version declaration: vcl 4.1;']);
});

test('a single-file program keeps every diagnostic', () => {
  const text = 'backend a { .host = "a"; }\nbackend b { .host = "b"; }\nsub vcl_recv { set req.url = std.tolower(req.url); }\n';
  const workspace = inMemory({ 'default.vcl': `vcl 4.1;\n${text}` });
  expect(codes(workspace, ws('default.vcl'))).toEqual([
    'vcl-vmod-import: Import std before calling std.tolower().',
    'vcl-unused-backend: Backend b is declared but never selected.',
  ]);
  const standalone = TextDocument.create('file:///default.vcl', 'vcl', 1, text);
  expect(validateVclDocument(standalone, defaults).map((diagnostic) => diagnostic.code)).toEqual(['vcl-vmod-import', 'vcl-version-header', 'vcl-unused-backend']);
});

test('include paths resolve relative to the including file and skip files over the size limit', () => {
  const workspace = inMemory({
    'main/default.vcl': 'vcl 4.1;\ninclude "./sub/a.vcl";\n',
    'main/sub/a.vcl': 'include "b.vcl";\n',
    'main/sub/b.vcl': 'sub b {}\n',
  });
  expect(workspace.contextFor(ws('main/sub/b.vcl')).included).toBe(true);
  expect(findVclFiles([fixture], 10)).toEqual([]);
});

test('a program split with include +glob has no diagnostics in the main file or the matched files', () => {
  const globFixture = path.join(__dirname, 'fixtures', 'includes-glob');
  const workspace = new VclWorkspace();
  const files = findVclFiles([globFixture]);
  for (const file of files) workspace.set(file, fs.readFileSync(file, 'utf8'));
  expect(files.length).toBe(3);
  for (const file of files) expect({ file: path.relative(globFixture, file), diagnostics: codes(workspace, file) }).toEqual({ file: path.relative(globFixture, file), diagnostics: [] });
});

test('include +glob matches only files in the pattern folder, relative to the including file or a parent folder', () => {
  const workspace = inMemory({
    'main/default.vcl': 'vcl 4.1;\ninclude +glob "./conf.d/*.vcl";\ninclude +glob "shared/b?.vcl";\n',
    'main/conf.d/a.vcl': 'sub a {}\n',
    'main/conf.d/nested/deep.vcl': 'sub deep {}\n',
    'main/conf.d/notes.txt.vcl.bak': 'sub bak {}\n',
    'shared/b1.vcl': 'sub b1 {}\n',
    'shared/b12.vcl': 'sub b12 {}\n',
  });
  expect(workspace.contextFor(ws('main/conf.d/a.vcl')).included).toBe(true);
  expect(workspace.contextFor(ws('shared/b1.vcl')).included).toBe(true);
  expect(workspace.contextFor(ws('main/conf.d/nested/deep.vcl')).included).toBe(false);
  expect(workspace.contextFor(ws('shared/b12.vcl')).included).toBe(false);
});

test('a file matched by include +glob still reports VMODs that no file of the program imports', () => {
  const workspace = inMemory({
    'default.vcl': 'vcl 4.1;\ninclude +glob "./lib/*.vcl";\n',
    'lib/a.vcl': 'sub normalize { set req.url = std.tolower(req.url); }\n',
  });
  expect(codes(workspace, ws('lib/a.vcl'))).toEqual(['vcl-vmod-import: Import std before calling std.tolower().']);
});
