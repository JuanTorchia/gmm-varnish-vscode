import { builtinVcl } from './builtins.generated';
import { vmodCatalog, VmodObject, VmodSymbol } from './vmods.generated';

export const targets = ['varnish-4.0', 'varnish-4.1', 'varnish-7.7', 'varnish-8.0', 'varnish-9.0', 'varnish-9.1', 'vinyl-9.0', 'vinyl-9.1'] as const;
export type Target = typeof targets[number];
export const targetNames: Record<Target, string> = {
  'varnish-4.0': 'VCL 4.0', 'varnish-4.1': 'VCL 4.1', 'varnish-7.7': 'Varnish Cache 7.7', 'varnish-8.0': 'Varnish Cache 8.0',
  'varnish-9.0': 'Varnish Cache 9.0', 'varnish-9.1': 'Varnish Cache 9.1', 'vinyl-9.0': 'Vinyl Cache 9.0', 'vinyl-9.1': 'Vinyl Cache 9.1',
};

/** The release each target continues. Varnish Cache 9 and Vinyl Cache 9 both continue Varnish Cache 8.0. */
const previousTarget: Partial<Record<Target, Target>> = {
  'varnish-4.1': 'varnish-4.0', 'varnish-7.7': 'varnish-4.1', 'varnish-8.0': 'varnish-7.7',
  'varnish-9.0': 'varnish-8.0', 'varnish-9.1': 'varnish-9.0', 'vinyl-9.0': 'varnish-8.0', 'vinyl-9.1': 'vinyl-9.0',
};

/** The releases of each project that made a change, for changes both projects made. */
export const cache90: readonly Target[] = ['varnish-9.0', 'vinyl-9.0'];
export const cache91: readonly Target[] = ['varnish-9.1', 'vinyl-9.1'];

/** True when `target` is one of `releases` or continues one of them. */
export function targetIncludes(target: Target, releases: readonly Target[]): boolean {
  for (let current: Target | undefined = target; current; current = previousTarget[current]) if (releases.includes(current)) return true;
  return false;
}

/** Names the `releases` in the history or future of `target`, or all of them if they only exist in the other project. */
export function releaseNames(releases: readonly Target[], target: Target): string {
  const related = releases.filter((release) => targetIncludes(target, [release]) || targetIncludes(release, [target]));
  return (related.length ? related : releases).map((release) => targetNames[release]).join(' or ');
}

export interface Settings {
  target: Target;
  validate: boolean;
  completion: boolean;
  upgradeChecks: boolean;
}

export const defaults: Settings = { target: 'vinyl-9.0', validate: true, completion: true, upgradeChecks: true };

/** Overridable subroutines with notes beyond their state and return actions. */
export const builtinSubDocs: Record<string, string> = {
  vcl_backend_refresh: 'Called when the backend answers a conditional request with 304 Not Modified, with the 304 as `beresp` and the cached object as `obj_stale`. `return (merge)` merges the headers into the stale object and reuses its body.',
  vcl_beresp_http10: 'Called by the built-in vcl_backend_response; abandons the fetch when an HTTP/1.0 backend response carries Transfer-Encoding. Override it to accept such responses.',
};

/** The state whose variables and return actions apply inside `sub`, if `sub` is a subroutine of the target's builtin.vcl. */
export function stateOf(sub: string, target: Target): string | undefined {
  return builtinVcl[target].subs[sub];
}

/** Return actions allowed in a subroutine of the target's builtin.vcl. */
export function returnActionsOf(sub: string, target: Target): readonly string[] | undefined {
  const state = stateOf(sub, target);
  return state ? builtinVcl[target].returns[state] : undefined;
}

export function builtinSubs(target: Target): string[] {
  return Object.keys(builtinVcl[target].subs);
}

/** The releases whose builtin.vcl defines `sub` while the one they continue does not. */
export function subSince(sub: string): Target[] {
  return targets.filter((target) => stateOf(sub, target) && !(previousTarget[target] && stateOf(sub, previousTarget[target])));
}

export const httpMethods: Record<string, readonly Target[] | undefined> = {
  GET: undefined, HEAD: undefined, PUT: undefined, POST: undefined, TRACE: undefined, OPTIONS: undefined, DELETE: undefined, PATCH: undefined,
  QUERY: cache91,
};

/** Variables of ban expressions that are not plain VCL variables, or that ban() accepts only on newer releases. */
export const banVariables: Record<string, { since: readonly Target[]; doc: string }> = {
  'obj.hfm': { since: cache91, doc: 'Ban expression variable: true for hit-for-miss objects.' },
  'obj.hfp': { since: cache91, doc: 'Ban expression variable: true for hit-for-pass objects.' },
  'obj.uncacheable': { since: cache91, doc: 'Ban expression variable: true for hit-for-miss and hit-for-pass objects.' },
};

export interface VariableInfo { subs: readonly string[] | '*'; writable: boolean; doc: string; since?: readonly Target[] }

const clientSubs = ['vcl_recv', 'vcl_pipe', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'];
const backendSubs = ['vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error', 'vcl_backend_refresh'];
const berespSubs = ['vcl_backend_response', 'vcl_backend_error', 'vcl_backend_refresh'];
const objStale = (doc: string): VariableInfo => ({ subs: ['vcl_backend_refresh'], writable: false, doc: `${doc} Only in vcl_backend_refresh.`, since: ['varnish-8.0'] });

export const variables: Record<string, VariableInfo> = {
  'req.url': { subs: clientSubs, writable: true, doc: 'The request URL, including the query string.' },
  'req.method': { subs: clientSubs, writable: true, doc: 'The client request method.' },
  'req.http.*': { subs: clientSubs, writable: true, doc: 'A client request header.' },
  'req.backend_hint': { subs: clientSubs, writable: true, doc: 'Backend or director selected for this request.' },
  'req.hash_always_miss': { subs: clientSubs, writable: true, doc: 'Force a cache miss while preserving an existing object.' },
  'req.hash_ignore_busy': { subs: clientSubs, writable: true, doc: 'Ignore a busy object during lookup.' },
  'req.max_age': { subs: clientSubs, writable: true, doc: 'Maximum cache-object age accepted by the request, from Varnish Cache 9.0 and Vinyl Cache 9.0.' },
  'req0.url': { subs: clientSubs, writable: false, doc: 'The request URL almost as originally received.', since: cache91 },
  'req0.method': { subs: clientSubs, writable: false, doc: 'The request method as originally received.', since: cache91 },
  'req0.proto': { subs: clientSubs, writable: false, doc: 'The HTTP protocol version as originally received.', since: cache91 },
  'req0.http.*': { subs: clientSubs, writable: false, doc: 'A request header almost as originally received.', since: cache91 },
  'req.ttl': { subs: clientSubs, writable: true, doc: 'Deprecated in Varnish Cache 9.0 and Vinyl Cache 9.0; use req.max_age.' },
  'bereq.url': { subs: ['vcl_pipe', ...backendSubs], writable: true, doc: 'The backend request URL.' },
  'bereq.method': { subs: ['vcl_pipe', ...backendSubs], writable: true, doc: 'The backend request method.' },
  'bereq.http.*': { subs: ['vcl_pipe', ...backendSubs], writable: true, doc: 'A backend request header.' },
  'bereq.retry_connect': { subs: backendSubs, writable: true, doc: 'Retry a failed reused backend connection, from Varnish Cache 9.0 and Vinyl Cache 9.0.' },
  'beresp.status': { subs: berespSubs, writable: true, doc: 'The backend response status.' },
  'beresp.http.*': { subs: berespSubs, writable: true, doc: 'A backend response header.' },
  'beresp.ttl': { subs: berespSubs, writable: true, doc: 'Object time to live.' },
  'beresp.grace': { subs: berespSubs, writable: true, doc: 'Time an expired object may be served while refreshing.' },
  'beresp.keep': { subs: berespSubs, writable: true, doc: 'Time an expired object remains available for conditional requests.' },
  'beresp.uncacheable': { subs: berespSubs, writable: true, doc: 'Marks the fetched object as hit-for-miss.' },
  'beresp.was_304': { subs: berespSubs, writable: false, doc: 'Whether the backend answered a conditional request with 304 Not Modified.', since: ['varnish-4.1'] },
  'beresp.esi_disable_xml_check': { subs: ['vcl_backend_response'], writable: true, doc: 'Allow ESI processing on non-XML bodies. Defaults to `feature esi_disable_xml_check`.', since: cache91 },
  'beresp.esi_ignore_https': { subs: ['vcl_backend_response'], writable: true, doc: 'Treat `<esi:include src="https://...">` as `http://...`. Defaults to `feature esi_ignore_https`.', since: cache91 },
  'beresp.esi_ignore_other_elements': { subs: ['vcl_backend_response'], writable: true, doc: 'Ignore XML syntax errors in ESI bodies. Defaults to `feature esi_ignore_other_elements`.', since: cache91 },
  'beresp.esi_remove_bom': { subs: ['vcl_backend_response'], writable: true, doc: 'Ignore a UTF-8 BOM in ESI bodies. Defaults to `feature esi_remove_bom`.', since: cache91 },
  'beresp.storage_hint': { subs: ['vcl_backend_response'], writable: false, doc: 'Removed in Varnish Cache 9.0 and Vinyl Cache 9.0.' },
  'resp.status': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'The client response status.' },
  'resp.http.*': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'A client response header.' },
  'resp.esi_include_onerror': { subs: ['vcl_deliver'], writable: true, doc: 'Whether an ESI sub-request needs `onerror="continue"` to resume delivery when its status is neither 200 nor 204. Defaults to `feature esi_include_onerror`.', since: cache91 },
  'resp.storage': { subs: ['vcl_synth'], writable: true, doc: 'Storage for the synthetic response body. Changing it discards the body as if `unset resp.body` had been called. Defaults to `storage.Synth`.', since: cache91 },
  'obj.uncacheable': { subs: ['vcl_deliver'], writable: false, doc: 'Whether the object is uncacheable (pass, hit-for-pass or hit-for-miss).' },
  'obj.hits': { subs: ['vcl_hit', 'vcl_deliver'], writable: false, doc: 'Number of cache hits on the object.' },
  'obj_stale.age': objStale('The age of the stale object.'),
  'obj_stale.can_esi': objStale('Whether the stale object can be ESI processed.'),
  'obj_stale.grace': objStale('The grace period of the stale object.'),
  'obj_stale.hits': objStale('The number of cache hits on the stale object.'),
  'obj_stale.http.*': objStale('A header stored in the stale object.'),
  'obj_stale.is_valid': objStale('Whether the stale object is still valid; false once it was invalidated, for example by a ban or purge.'),
  'obj_stale.keep': objStale('The keep period of the stale object.'),
  'obj_stale.proto': objStale('The HTTP protocol version stored in the stale object.'),
  'obj_stale.reason': objStale('The HTTP reason phrase stored in the stale object.'),
  'obj_stale.status': objStale('The HTTP status stored in the stale object.'),
  'obj_stale.storage': objStale('The storage backend of the stale object.'),
  'obj_stale.time': objStale('The time the stale object was created.'),
  'obj_stale.ttl': objStale('The time to live of the stale object.'),
  'obj_stale.uncacheable': objStale('Whether the stale object is uncacheable.'),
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
  if (/\b(?:req0?|bereq)\.method\s*[!=]=\s*"\w*$/.test(linePrefix)) {
    return Object.entries(httpMethods).filter(([, since]) => !since || targetIncludes(target, since)).map(([label, since]) => ({ label, detail: `HTTP request method${since ? ` (${releaseNames(since, target)})` : ''}` }));
  }
  if (/\bban\s*\(\s*"[^"]*$/.test(linePrefix)) {
    return Object.entries(banVariables).filter(([, info]) => targetIncludes(target, info.since)).map(([label, info]) => ({ label, detail: info.doc }));
  }
  return undefined;
}

/** Hover text for built-in subroutines, variables and the 9.1 additions that are not plain variables or VMOD symbols. */
export function hoverMarkdown(word: string, line: string, target: Target = defaults.target): string | undefined {
  const requires = (since: readonly Target[] | undefined): string => since ? `\n\nRequires ${releaseNames(since, target)}.` : '';
  const info = variableInfo(word);
  const ban = banVariables[word];
  if (info) {
    const banNote = ban ? `\n\n${ban.doc} Usable in ban() from ${releaseNames(ban.since, target)}.` : '';
    return `**${word}**  \n${info.doc}\n\n${info.writable ? 'Read/write' : 'Read-only'}${info.subs === '*' ? ' in all subroutines.' : ` in: ${info.subs.join(', ')}.`}${requires(info.since)}${banNote}`;
  }
  if (ban) return `**${word}**  \n${ban.doc}${requires(ban.since)}`;
  const since = subSince(word);
  if (since.length) {
    const actions = returnActionsOf(word, target) ?? returnActionsOf(word, targets[targets.length - 1])!;
    return `**${word}** — built-in VCL subroutine.${builtinSubDocs[word] ? ` ${builtinSubDocs[word]}` : ''}\n\nAllowed returns: ${actions.map(v => `\`${v}\``).join(', ')}.${stateOf(word, target) ? '' : requires(since)}`;
  }
  if (word in httpMethods && /\.method\b/.test(line)) return `**${word}** — HTTP request method.${requires(httpMethods[word])}`;
  return undefined;
}
