import { vmodCatalog, VmodObject, VmodSymbol } from './vmods.generated';

export const targets = ['varnish-4.0', 'varnish-4.1', 'varnish-7.7', 'vinyl-9.0', 'vinyl-9.1'] as const;
export type Target = typeof targets[number];
export const targetNames: Record<Target, string> = {
  'varnish-4.0': 'VCL 4.0', 'varnish-4.1': 'VCL 4.1', 'varnish-7.7': 'Varnish Cache 7.7', 'vinyl-9.0': 'Vinyl Cache 9.0', 'vinyl-9.1': 'Vinyl Cache 9.1',
};

/** True when `target` is `minimum` or a later release. */
export function targetAtLeast(target: Target, minimum: string): boolean {
  return targets.indexOf(target) >= targets.indexOf(minimum as Target);
}

export interface Settings {
  target: Target;
  validate: boolean;
  completion: boolean;
  upgradeChecks: boolean;
}

export const defaults: Settings = { target: 'vinyl-9.0', validate: true, completion: true, upgradeChecks: true };

export const returnActions: Record<string, readonly string[]> = {
  vcl_init: ['ok', 'fail'], vcl_fini: ['ok'],
  vcl_recv: ['hash', 'pass', 'pipe', 'purge', 'synth', 'restart', 'fail', 'vcl'],
  vcl_pipe: ['pipe', 'synth', 'fail'], vcl_pass: ['fetch', 'restart', 'synth', 'fail'],
  vcl_hash: ['lookup', 'fail'], vcl_purge: ['restart', 'synth', 'fail'],
  vcl_hit: ['deliver', 'pass', 'restart', 'synth', 'fail'],
  vcl_miss: ['fetch', 'pass', 'restart', 'synth', 'fail'],
  vcl_backend_fetch: ['fetch', 'abandon', 'error', 'fail'],
  vcl_backend_response: ['deliver', 'retry', 'abandon', 'pass', 'error', 'fail'],
  vcl_backend_error: ['deliver', 'retry', 'abandon', 'fail'],
  vcl_deliver: ['deliver', 'restart', 'synth', 'fail'], vcl_synth: ['deliver', 'restart', 'fail'],
};

/** Subroutines of the built-in VCL that run inside a state and share its variables and return actions. */
export const builtinHelpers: Record<string, { state: string; since: string; doc: string }> = {
  vcl_beresp_http10: { state: 'vcl_backend_response', since: 'vinyl-9.1', doc: 'Called by the built-in vcl_backend_response; abandons the fetch when an HTTP/1.0 backend response carries Transfer-Encoding. Override it to accept such responses.' },
};
for (const [name, helper] of Object.entries(builtinHelpers)) returnActions[name] = returnActions[helper.state];

/** The state whose variables and return actions apply inside `sub`. */
export function stateOf(sub: string): string {
  return builtinHelpers[sub]?.state ?? sub;
}

export const httpMethods: Record<string, string | undefined> = {
  GET: undefined, HEAD: undefined, PUT: undefined, POST: undefined, TRACE: undefined, OPTIONS: undefined, DELETE: undefined, PATCH: undefined,
  QUERY: 'vinyl-9.1',
};

/** Variables of ban expressions that are not plain VCL variables, or that ban() accepts only on newer releases. */
export const banVariables: Record<string, { since: string; doc: string }> = {
  'obj.hfm': { since: 'vinyl-9.1', doc: 'Ban expression variable: true for hit-for-miss objects.' },
  'obj.hfp': { since: 'vinyl-9.1', doc: 'Ban expression variable: true for hit-for-pass objects.' },
  'obj.uncacheable': { since: 'vinyl-9.1', doc: 'Ban expression variable: true for hit-for-miss and hit-for-pass objects.' },
};

export interface VariableInfo { subs: readonly string[] | '*'; writable: boolean; doc: string; since?: string }

const clientSubs = ['vcl_recv', 'vcl_pipe', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'];
const backendSubs = ['vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'];

export const variables: Record<string, VariableInfo> = {
  'req.url': { subs: clientSubs, writable: true, doc: 'The request URL, including the query string.' },
  'req.method': { subs: clientSubs, writable: true, doc: 'The client request method.' },
  'req.http.*': { subs: clientSubs, writable: true, doc: 'A client request header.' },
  'req.backend_hint': { subs: clientSubs, writable: true, doc: 'Backend or director selected for this request.' },
  'req.hash_always_miss': { subs: clientSubs, writable: true, doc: 'Force a cache miss while preserving an existing object.' },
  'req.hash_ignore_busy': { subs: clientSubs, writable: true, doc: 'Ignore a busy object during lookup.' },
  'req.max_age': { subs: clientSubs, writable: true, doc: 'Vinyl Cache 9.0 maximum cache-object age accepted by the request.' },
  'req0.url': { subs: clientSubs, writable: false, doc: 'The request URL almost as originally received.', since: 'vinyl-9.1' },
  'req0.method': { subs: clientSubs, writable: false, doc: 'The request method as originally received.', since: 'vinyl-9.1' },
  'req0.proto': { subs: clientSubs, writable: false, doc: 'The HTTP protocol version as originally received.', since: 'vinyl-9.1' },
  'req0.http.*': { subs: clientSubs, writable: false, doc: 'A request header almost as originally received.', since: 'vinyl-9.1' },
  'req.ttl': { subs: clientSubs, writable: true, doc: 'Deprecated in Vinyl Cache 9.0; use req.max_age.' },
  'bereq.url': { subs: ['vcl_pipe', 'vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'The backend request URL.' },
  'bereq.method': { subs: ['vcl_pipe', ...backendSubs], writable: true, doc: 'The backend request method.' },
  'bereq.http.*': { subs: ['vcl_pipe', 'vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'A backend request header.' },
  'bereq.retry_connect': { subs: backendSubs, writable: true, doc: 'Vinyl Cache 9.0: retry a failed reused backend connection.' },
  'beresp.status': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'The backend response status.' },
  'beresp.http.*': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'A backend response header.' },
  'beresp.ttl': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Object time to live.' },
  'beresp.grace': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Time an expired object may be served while refreshing.' },
  'beresp.keep': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Time an expired object remains available for conditional requests.' },
  'beresp.uncacheable': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Marks the fetched object as hit-for-miss.' },
  'beresp.esi_disable_xml_check': { subs: ['vcl_backend_response'], writable: true, doc: 'Allow ESI processing on non-XML bodies. Defaults to `feature esi_disable_xml_check`.', since: 'vinyl-9.1' },
  'beresp.esi_ignore_https': { subs: ['vcl_backend_response'], writable: true, doc: 'Treat `<esi:include src="https://...">` as `http://...`. Defaults to `feature esi_ignore_https`.', since: 'vinyl-9.1' },
  'beresp.esi_ignore_other_elements': { subs: ['vcl_backend_response'], writable: true, doc: 'Ignore XML syntax errors in ESI bodies. Defaults to `feature esi_ignore_other_elements`.', since: 'vinyl-9.1' },
  'beresp.esi_remove_bom': { subs: ['vcl_backend_response'], writable: true, doc: 'Ignore a UTF-8 BOM in ESI bodies. Defaults to `feature esi_remove_bom`.', since: 'vinyl-9.1' },
  'beresp.storage_hint': { subs: ['vcl_backend_response'], writable: false, doc: 'Removed in Vinyl Cache 9.0.' },
  'resp.status': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'The client response status.' },
  'resp.http.*': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'A client response header.' },
  'resp.esi_include_onerror': { subs: ['vcl_deliver'], writable: true, doc: 'Whether an ESI sub-request needs `onerror="continue"` to resume delivery when its status is neither 200 nor 204. Defaults to `feature esi_include_onerror`.', since: 'vinyl-9.1' },
  'resp.storage': { subs: ['vcl_synth'], writable: true, doc: 'Storage for the synthetic response body. Changing it discards the body as if `unset resp.body` had been called. Defaults to `storage.Synth`.', since: 'vinyl-9.1' },
  'obj.uncacheable': { subs: ['vcl_deliver'], writable: false, doc: 'Whether the object is uncacheable (pass, hit-for-pass or hit-for-miss).' },
  'obj.hits': { subs: ['vcl_hit', 'vcl_deliver'], writable: false, doc: 'Number of cache hits on the object.' },
  'client.ip': { subs: '*', writable: false, doc: 'Client IP address.' },
  'server.ip': { subs: '*', writable: false, doc: 'Server IP address.' },
  'now': { subs: '*', writable: false, doc: 'Current time.' },
};

export { vmodCatalog };
export type { VmodObject, VmodSymbol };

/** A module-level function or object constructor, e.g. `std.log` or `directors.round_robin`. */
export function vmodSymbol(moduleName: string, name: string): VmodSymbol | undefined {
  const module = vmodCatalog[moduleName];
  return module?.functions[name] ?? module?.objects[name];
}

export function variableInfo(variable: string): VariableInfo | undefined {
  return variables[variable] ?? variables[variable.replace(/\.http\..+$/, '.http.*')];
}

/** Request methods or ban variables to complete inside the string the cursor is in, if it is one of those. */
export function stringCompletions(linePrefix: string, target: Target): { label: string; detail: string }[] | undefined {
  const requires = (since: string | undefined): string => since ? ` (${targetNames[since as Target]})` : '';
  if (/\b(?:req0?|bereq)\.method\s*[!=]=\s*"\w*$/.test(linePrefix)) {
    return Object.entries(httpMethods).filter(([, since]) => !since || targetAtLeast(target, since)).map(([label, since]) => ({ label, detail: `HTTP request method${requires(since)}` }));
  }
  if (/\bban\s*\(\s*"[^"]*$/.test(linePrefix)) {
    return Object.entries(banVariables).filter(([, info]) => targetAtLeast(target, info.since)).map(([label, info]) => ({ label, detail: info.doc }));
  }
  return undefined;
}

/** Hover text for the VCL 9.1 additions that are not plain variables or VMOD symbols. */
export function hoverMarkdown(word: string, line: string): string | undefined {
  const requires = (since: string | undefined): string => since ? `\n\nRequires ${targetNames[since as Target]}.` : '';
  const info = variableInfo(word);
  const ban = banVariables[word];
  if (info) {
    const banNote = ban ? `\n\n${ban.doc} Usable in ban() from ${targetNames[ban.since as Target]}.` : '';
    return `**${word}**  \n${info.doc}\n\n${info.writable ? 'Read/write' : 'Read-only'}${info.subs === '*' ? ' in all subroutines.' : ` in: ${info.subs.join(', ')}.`}${requires(info.since)}${banNote}`;
  }
  if (ban) return `**${word}**  \n${ban.doc}${requires(ban.since)}`;
  const helper = builtinHelpers[word];
  if (returnActions[word]) return `**${word}** — built-in VCL subroutine.${helper ? ` ${helper.doc}` : ''}\n\nAllowed returns: ${returnActions[word].map(v => `\`${v}\``).join(', ')}.${requires(helper?.since)}`;
  if (word in httpMethods && /\.method\b/.test(line)) return `**${word}** — HTTP request method.${requires(httpMethods[word])}`;
  return undefined;
}
