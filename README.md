# Varnish VCL Config

Varnish and Vinyl Cache language intelligence for VS Code: catch invalid VCL, navigate a configuration, and plan a Vinyl 9 migration without leaving the editor.

[![Version](https://img.shields.io/visual-studio-marketplace/v/gmm.gmm-varnish-vscode?logo=visualstudiocode)](https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/gmm.gmm-varnish-vscode)](https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode)
[![Open VSX Downloads](https://img.shields.io/open-vsx/dt/gmm/gmm-varnish-vscode)](https://open-vsx.org/extension/gmm/gmm-varnish-vscode)
[![Star on GitHub](https://img.shields.io/github/stars/JuanTorchia/gmm-varnish-vscode?style=social&label=Star%20on%20GitHub)](https://github.com/JuanTorchia/gmm-varnish-vscode)
[![CI](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/ci.yml/badge.svg)](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/JuanTorchia/gmm-varnish-vscode)](LICENSE)

![VCL diagnostics in VS Code](docs/images/diagnostics.png)

## Install

Open source on [GitHub](https://github.com/JuanTorchia/gmm-varnish-vscode). If it helps you, a [star](https://github.com/JuanTorchia/gmm-varnish-vscode) helps others find it.

- [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode) — select **Install** or search for **Varnish VCL**.
- [Open VSX Registry](https://open-vsx.org/extension/gmm/gmm-varnish-vscode) — for VSCodium, Cursor, Windsurf, Gitpod and Eclipse Theia.
- [GMM Hub product page](https://gmmhub.net/products/vcl-config-vscode?utm_source=github&utm_medium=readme&utm_campaign=varnish-vscode).
- Prefer IntelliJ IDEA, WebStorm or another JetBrains IDE? Install [VCL Config from JetBrains Marketplace](https://plugins.jetbrains.com/plugin/37188-vcl-config) or see its [source](https://github.com/JuanTorchia/gmm-varnish-jetbrains).

Requires VS Code **1.110.0 or newer**. The language server supports VCL 4.0/4.1, Varnish Cache 7.7, 8.0, 9.0 and 9.1, and Vinyl Cache 9.0 and 9.1 targets. The official `varnish` Docker image runs Varnish Cache 9.1: select `varnish-9.1` for it.

## Quality evidence and release cadence

Changes accumulate on [`main`](https://github.com/JuanTorchia/gmm-varnish-vscode/commits/main) and in the [Unreleased changelog](CHANGELOG.md#unreleased) without publishing a version for every merge. Stable releases are limited to at most one per week, on Mondays. Before a stable tag is created, the candidate commit must have successful [CI](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/ci.yml) and [CodeQL](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/codeql.yml) results, passing [upstream corpus tests](test/corpus.test.js), and a successful manual [VMOD catalog drift](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/catalog-drift.yml) run.

Only a fix for a disclosed CVE or a critical crash that prevents normal use may bypass that cadence, and the exception must be recorded in the changelog and release notes. A pre-release channel is not configured. See the [release policy](docs/release.md), [test commands](CONTRIBUTING.md), [releases](https://github.com/JuanTorchia/gmm-varnish-vscode/releases), [contribution guide](CONTRIBUTING.md), and [security policy](SECURITY.md) for the records and procedures.

## Features and examples

| Workflow | Try it | What it demonstrates |
| --- | --- | --- |
| Validation, completion, hover, symbols and formatting | [`examples/reverse-proxy/default.vcl`](examples/reverse-proxy/default.vcl) | A production-shaped origin, cache bypasses and response TTL policy. |
| Bundled VMOD catalog | [`examples/directors/default.vcl`](examples/directors/default.vcl) | A fallback director with `std.cache_req_body()`, `std.getenv()`, `std.syslog()` and `std.bytes()`, and no false positives. |
| Go to Definition for backends, ACLs, subroutines and includes | [`examples/includes/default.vcl`](examples/includes/default.vcl) | Split VCL with an included backend definition. |
| Common-mistake lint | [`examples/diagnostics/broken.vcl`](examples/diagnostics/broken.vcl) | Invalid returns, missing VMOD imports and variable-context errors. |
| Varnish → Vinyl Cache 9.x checks | [`examples/migration/vinyl-9.vcl`](examples/migration/vinyl-9.vcl) | Removed and deprecated variables and removed `std` functions with actionable diagnostics. |
| Snippets and context-aware completion | [`examples/completion/starter.vcl`](examples/completion/starter.vcl) | Built-in subroutines, variables, actions and VMOD functions. |

Every example is commented for people and opened by the real extension host in CI. Expected diagnostics are asserted from `# EXPECT:` annotations; see the [examples guide](examples/README.md).

## What the extension understands

- TextMate syntax highlighting and snippets for `.vcl` files.
- Parse diagnostics for unbalanced blocks and missing VCL version declarations.
- Context-aware completion and hover with signatures for built-in subroutines, return actions, VCL variables, and the VMODs bundled with Varnish Cache and Vinyl Cache: `std`, `directors`, `blob`, `cookie`, `h2`, `math`, `proxy`, `purge`, `unix` and, on Varnish Cache 9, `tls`, including methods of director and blob objects.
- Return-action validation per built-in subroutine and read/write validation for request, backend and response variables.
- Hover documentation, document symbols and Go to Definition for backends, ACLs, subroutines and included files.
- Programs split with `include` or `include +glob` are validated as a whole: included files need no `vcl 4.1;` header and see the imports and backends of the rest of the program.
- Lint for deprecated syntax, missing VMOD imports, unknown functions, functions newer than the selected target, and unused backends (backends added to a director with `.add_backend()` count as used).
- Varnish Cache 9 and Vinyl Cache 9 upgrade checks, including removed `beresp.storage_hint`, deprecated `req.ttl`, and `std.real2integer()`, `std.real2time()`, `std.time2integer()` and `std.time2real()`, which Varnish Cache 8.0 removed.
- Varnish Cache 9.1 and Vinyl Cache 9.1 upgrade checks: the removed `synthetic()` action, with a quick fix to `resp.body` or `beresp.body`, and IPv4-mapped IPv6 addresses in ACLs, which no longer match.
- Built-in subroutines and return actions of each target, taken from its `builtin.vcl` and reference: `sub vcl_*` names the target does not define (such as a misspelled `vcl_recive`) are reported, and `return (miss)` in `vcl_hit` is accepted on VCL 4.1 only.
- Varnish Cache 8.0 additions: `vcl_backend_refresh` with `return (merge)`, `return (obj_stale)` and `return (beresp)`, the read-only `obj_stale.*` variables and `beresp.was_304` there, reported on older targets.
- Varnish Cache 9.1 and Vinyl Cache 9.1 additions: `req0.*`, `beresp.esi_*`, `resp.esi_include_onerror`, `resp.storage` in `vcl_synth`, the `obj.hfm`, `obj.hfp` and `obj.uncacheable` ban variables, the built-in `vcl_req_range` subroutine and the `QUERY` method, reported on older targets.
- Idempotent document formatting that keeps strings, long strings, inline C and comments byte for byte, and a **VCL: Restart Language Server** recovery command.

The VMOD catalog is generated from the official `vmod_*.vcc` interface files of Varnish Cache 7.7.3, 8.0.2, 9.0.5 and 9.1.1 and Vinyl Cache 9.0.2 and 9.1.0, and a weekly job reports upstream drift. The upstream-derived robustness corpus covers 100 licensed programs from the Varnish Cache test suite plus 135 Vinyl Cache 9.1 programs that call bundled VMODs and 14 that use the variables new in 9.1; every program must also format idempotently. CI also compiles a set of programs with `varnishd` from the official `varnish:9.0.5` and `varnish:9.1.1` images and checks that the extension reports the ones it rejects. It is separate from the concise, user-facing examples above.

## Quick start

Open any `.vcl` file. Choose the target runtime under **Settings › VCL Config › Target**. For a new file, type `vcl`, `backend`, `acl`, or `vcl_recv` to insert a snippet.

```vcl
vcl 4.1;

backend origin {
    .host = "127.0.0.1";
    .port = "8080";
}

sub vcl_recv {
    set req.backend_hint = origin;
    return (hash);
}
```

## Settings

<!-- settings:start -->
| Setting | Default | Purpose |
| --- | --- | --- |
| `vcl.target` | `"vinyl-9.0"` | Runtime used for validation and upgrade checks. |
| `vcl.validate.enable` | `true` | Enable live VCL diagnostics. |
| `vcl.completion.enable` | `true` | Enable context-aware VCL completion. |
| `vcl.upgradeChecks` | `true` | Check VCL for Varnish Cache 9.x and Vinyl Cache 9.x breaking changes and deprecations, including `std` functions removed in Varnish Cache 8.0. |
| `vcl.trace.server` | `"off"` | Language server trace level. |
| `vcl.ratingPrompt.enabled` | `true` | Occasionally ask for a rating or a GitHub star after regular use (at most twice, never in the first session). No telemetry. |
<!-- settings:end -->

The Varnish Cache 9 checks follow its [upgrade notes](https://github.com/varnish/varnish/blob/varnish-9.1.1/doc/sphinx/whats-new/upgrading-9.0.rst) and [change log](https://github.com/varnish/varnish/blob/varnish-9.1.1/doc/changes.rst). The Vinyl Cache checks follow the official [9.0](https://vinyl-cache.org/docs/trunk/whats-new/changes-9.0.html) and [9.1](https://vinyl-cache.org/docs/9.1/whats-new/changes-9.1.html) release notes and the [Varnish Cache 8.0 changes](https://www.varnish.org/docs/whats-new/changes-8.0/).

## FAQ and troubleshooting

### Why is a diagnostic different from `varnishd -C`?

Select the matching `vcl.target`. The extension performs fast, local static analysis and does not replace compilation against the exact VMODs installed on your server.

### Why does completion or navigation not appear?

Confirm the file uses the `.vcl` extension and the language mode is **VCL**. Run **VCL: Restart Language Server**, then check `vcl.completion.enable` and `vcl.validate.enable`.

### How do I debug the language server?

Set `vcl.trace.server` to `messages` or `verbose`, reproduce the problem, and copy the relevant output. Remove hostnames, secrets and internal paths before sharing it.

### How do I report a false positive?

Open the quick fix menu on the diagnostic and choose **Report false positive**. It opens an issue form in the browser with the rule ID, the extension version and the `vcl.target` release. You write the rest: add the smallest VCL that reproduces it, without secrets or internal hostnames.

### Does the extension upload my configuration?

No. It collects no telemetry, contacts no configured backend, and analyzes files locally in the bundled language server. **Report false positive** opens a GitHub page with the rule ID and two versions in the address, only when you choose it.

### Why did VCL Config ask me for a rating?

After at least five days with a VCL file validated without errors, spread over two weeks, it may ask once for a rating or a GitHub star, and at most twice ever. It never asks in the first session, and **Don't ask again** or `vcl.ratingPrompt.enabled: false` turns it off. Nothing is sent anywhere unless you choose an action, which opens your browser.

## Community and security

- Run **VCL Config: Star on GitHub / Report an Issue** from the Command Palette to open the repository, a new issue or Discussions.
- Ask usage questions in [Discussions](https://github.com/JuanTorchia/gmm-varnish-vscode/discussions).
- Report reproducible bugs with the [bug form](https://github.com/JuanTorchia/gmm-varnish-vscode/issues/new?template=bug.yml).
- Read [CONTRIBUTING](CONTRIBUTING.md), [SUPPORT](SUPPORT.md), [SECURITY](SECURITY.md), [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md) and the [changelog](CHANGELOG.md).

MIT © Juan Torchia / GMM Software Solutions.
