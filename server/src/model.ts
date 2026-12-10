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
  vcl_recv: ['hash', 'pass', 'pipe', 'purge', 'synth', 'restart', 'fail'],
  vcl_pipe: ['pipe', 'synth', 'fail'], vcl_pass: ['fetch', 'restart', 'synth', 'fail'],
  vcl_hash: ['lookup'], vcl_purge: ['restart', 'synth'],
  vcl_hit: ['deliver', 'pass', 'restart', 'synth', 'fail'],
  vcl_miss: ['fetch', 'pass', 'restart', 'synth', 'fail'],
  vcl_backend_fetch: ['fetch', 'abandon', 'fail'],
  vcl_backend_response: ['deliver', 'retry', 'abandon', 'fail'],
  vcl_backend_error: ['deliver', 'retry', 'abandon', 'fail'],
  vcl_deliver: ['deliver', 'restart', 'synth', 'fail'], vcl_synth: ['deliver', 'restart', 'fail'],
};

export const variables: Record<string, { subs: readonly string[] | '*'; writable: boolean; doc: string }> = {
  'req.url': { subs: ['vcl_recv', 'vcl_pipe', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'], writable: true, doc: 'The request URL, including the query string.' },
  'req.method': { subs: ['vcl_recv', 'vcl_pipe', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'], writable: true, doc: 'The client request method.' },
  'req.http.*': { subs: ['vcl_recv', 'vcl_pipe', 'vcl_hash', 'vcl_hit', 'vcl_miss', 'vcl_pass', 'vcl_purge', 'vcl_deliver', 'vcl_synth'], writable: true, doc: 'A client request header.' },
  'req.backend_hint': { subs: ['vcl_recv'], writable: true, doc: 'Backend or director selected for this request.' },
  'req.hash_always_miss': { subs: ['vcl_recv'], writable: true, doc: 'Force a cache miss while preserving an existing object.' },
  'req.hash_ignore_busy': { subs: ['vcl_recv'], writable: true, doc: 'Ignore a busy object during lookup.' },
  'req.max_age': { subs: ['vcl_recv'], writable: true, doc: 'Vinyl Cache 9.0 maximum cache-object age accepted by the request.' },
  'req.ttl': { subs: ['vcl_recv'], writable: true, doc: 'Deprecated in Vinyl Cache 9.0; use req.max_age.' },
  'bereq.url': { subs: ['vcl_pipe', 'vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'The backend request URL.' },
  'bereq.method': { subs: ['vcl_pipe', 'vcl_backend_fetch'], writable: true, doc: 'The backend request method.' },
  'bereq.http.*': { subs: ['vcl_pipe', 'vcl_backend_fetch', 'vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'A backend request header.' },
  'bereq.retry_connect': { subs: ['vcl_backend_fetch'], writable: true, doc: 'Vinyl Cache 9.0: retry a failed reused backend connection.' },
  'beresp.status': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'The backend response status.' },
  'beresp.http.*': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'A backend response header.' },
  'beresp.ttl': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Object time to live.' },
  'beresp.grace': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Time an expired object may be served while refreshing.' },
  'beresp.keep': { subs: ['vcl_backend_response', 'vcl_backend_error'], writable: true, doc: 'Time an expired object remains available for conditional requests.' },
  'beresp.uncacheable': { subs: ['vcl_backend_response'], writable: true, doc: 'Marks the fetched object as hit-for-miss.' },
  'beresp.storage_hint': { subs: ['vcl_backend_response'], writable: false, doc: 'Removed in Vinyl Cache 9.0.' },
  'resp.status': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'The client response status.' },
  'resp.http.*': { subs: ['vcl_deliver', 'vcl_synth'], writable: true, doc: 'A client response header.' },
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

export function variableInfo(variable: string): { subs: readonly string[] | '*'; writable: boolean; doc: string } | undefined {
  return variables[variable] ?? variables[variable.replace(/\.http\..+$/, '.http.*')];
}
