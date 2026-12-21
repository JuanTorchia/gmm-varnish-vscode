import * as fs from 'fs';
import * as path from 'path';

/** What the rest of the VCL program tells about one file, across `include` statements. */
export interface ProgramContext {
  /** Another workspace file includes this one, so it needs no `vcl X.Y;` header of its own. */
  included: boolean;
  /** A main file whose program contains this file was found; otherwise unresolved references are not reported. */
  resolved: boolean;
  imports: ReadonlySet<string>;
  references: ReadonlySet<string>;
  /** The first backend of each program, which receives requests without an explicit selection. */
  implicitDefaults: ReadonlySet<string>;
}

type Statement = { include: string; glob: boolean } | { backend: string };

interface FileFacts {
  text: string;
  header: boolean;
  imports: string[];
  references: Set<string>;
  statements: Statement[];
}

export const maxIndexedFileBytes = 1024 * 1024;
const maxIndexedFiles = 2000;

export function hasVersionHeader(text: string): boolean {
  return /^\s*vcl\s+4\.[01]\s*;/m.test(text);
}

/** Names used outside strings and comments, except where a backend is declared. */
export function referencedNames(code: string): Set<string> {
  return new Set(Array.from(code.replace(/#.*$/gm, '').replace(/"[^"]*"/g, '""').matchAll(/(?<![\w.])(?<!\bbackend\s+)([A-Za-z_]\w*)/g), (match) => match[1]));
}

function factsOf(text: string): FileFacts {
  const code = text.replace(/#.*$/gm, '');
  return {
    text,
    header: hasVersionHeader(code),
    imports: Array.from(code.matchAll(/^\s*import\s+([A-Za-z_]\w*)\b/gm), (match) => match[1]),
    references: referencedNames(code),
    statements: Array.from(code.matchAll(/^\s*(?:include\s+(\+glob\s+)?"([^"]+)"|backend\s+([A-Za-z_]\w*))/gm), (match) => match[2] !== undefined ? { include: match[2], glob: Boolean(match[1]) } : { backend: match[3] }),
  };
}

/** A glob(3) pattern as a regular expression over `/`-separated paths: `*`, `?` and `[...]` never cross a folder. */
function globRegExp(pattern: string): RegExp {
  const source = pattern.split(path.sep).join('/').replace(/\[(!?)([^\]/]*)\]|[*?]|[^*?[]+|\[/g, (part, negated: string | undefined, set: string | undefined) =>
    set !== undefined ? `[${negated ? '^' : ''}${set.replace(/[\\^]/g, '\\$&')}]` : part === '*' ? '[^/]*' : part === '?' ? '[^/]' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`^${source}$`);
}

/** The `.vcl` files under the given folders, skipping hidden folders, node_modules and files over the size limit. */
export function findVclFiles(roots: string[], maxBytes = maxIndexedFileBytes): string[] {
  const found: string[] = [];
  const pending = [...roots];
  while (pending.length && found.length < maxIndexedFiles) {
    const dir = pending.pop()!;
    let entries: fs.Dirent[];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (!entry.name.startsWith('.') && entry.name !== 'node_modules') pending.push(file); }
      else if (entry.isFile() && entry.name.endsWith('.vcl') && fs.statSync(file).size <= maxBytes && found.length < maxIndexedFiles) found.push(file);
    }
  }
  return found;
}

/** An index of the workspace's VCL files that knows which main files include which fragments. */
export class VclWorkspace {
  private readonly files = new Map<string, FileFacts>();
  private includers?: Map<string, Set<string>>;

  set(file: string, text: string): void {
    if (this.files.get(file)?.text === text) return;
    this.files.set(file, factsOf(text));
    this.includers = undefined;
  }

  delete(file: string): void {
    if (this.files.delete(file)) this.includers = undefined;
  }

  text(file: string): string | undefined {
    return this.files.get(file)?.text;
  }

  contextFor(file: string): ProgramContext {
    const includers = this.includerMap().get(file);
    const mains = includers?.size ? this.mainsAbove(file) : this.files.get(file)?.header ? [file] : [];
    const imports = new Set<string>();
    const references = new Set<string>();
    const implicitDefaults = new Set<string>();
    for (const main of mains) {
      const backends: string[] = [];
      for (const member of this.program(main, backends)) {
        const facts = this.files.get(member)!;
        facts.imports.forEach((name) => imports.add(name));
        facts.references.forEach((name) => references.add(name));
      }
      if (backends.length) implicitDefaults.add(backends[0]);
    }
    return { included: Boolean(includers?.size), resolved: mains.length > 0, imports, references, implicitDefaults };
  }

  /** Varnish looks up relative includes next to the including file and in vcl_path, usually the main file's folder: try every parent folder. */
  private resolve(from: string, statement: { include: string; glob: boolean }): string[] {
    const dirs: string[] = [];
    if (path.isAbsolute(statement.include)) dirs.push('');
    else for (let dir = path.dirname(from); ; dir = path.dirname(dir)) { dirs.push(dir); if (path.dirname(dir) === dir) break; }
    for (const dir of dirs) {
      const candidate = dir ? path.join(dir, statement.include) : path.normalize(statement.include);
      if (!statement.glob) { if (this.files.has(candidate)) return [candidate]; continue; }
      const pattern = globRegExp(candidate);
      const matches = Array.from(this.files.keys()).filter((file) => pattern.test(file.split(path.sep).join('/'))).sort();
      if (matches.length) return matches;
    }
    return [];
  }

  private includerMap(): Map<string, Set<string>> {
    if (this.includers) return this.includers;
    const includers = new Map<string, Set<string>>();
    for (const [file, facts] of this.files) {
      for (const statement of facts.statements) {
        if (!('include' in statement)) continue;
        for (const target of this.resolve(file, statement)) if (target !== file) includers.set(target, (includers.get(target) ?? new Set()).add(file));
      }
    }
    return this.includers = includers;
  }

  private mainsAbove(file: string): string[] {
    const includers = this.includerMap();
    const seen = new Set([file]);
    const pending = [file];
    const mains: string[] = [];
    while (pending.length) {
      const current = pending.pop()!;
      const parents = includers.get(current);
      if (!parents?.size) { mains.push(current); continue; }
      for (const parent of parents) if (!seen.has(parent)) { seen.add(parent); pending.push(parent); }
    }
    return mains;
  }

  /** The files of the program rooted at `main`, collecting its backends in declaration order. */
  private program(main: string, backends: string[], members = new Set<string>()): Set<string> {
    if (members.has(main)) return members;
    members.add(main);
    for (const statement of this.files.get(main)!.statements) {
      if ('backend' in statement) backends.push(statement.backend);
      else for (const target of this.resolve(main, statement)) this.program(target, backends, members);
    }
    return members;
  }
}
