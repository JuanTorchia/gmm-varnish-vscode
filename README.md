# VCL Config

Varnish and Vinyl Cache language intelligence for VS Code: catch invalid VCL, navigate a configuration, and plan a Vinyl 9 migration without leaving the editor.

[![Version](https://img.shields.io/visual-studio-marketplace/v/gmm.gmm-varnish-vscode?logo=visualstudiocode)](https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/gmm.gmm-varnish-vscode)](https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode)
[![Open VSX Downloads](https://img.shields.io/open-vsx/dt/gmm/gmm-varnish-vscode)](https://open-vsx.org/extension/gmm/gmm-varnish-vscode)
[![CI](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/ci.yml/badge.svg)](https://github.com/JuanTorchia/gmm-varnish-vscode/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/JuanTorchia/gmm-varnish-vscode)](LICENSE)

![VCL diagnostics in VS Code](docs/images/diagnostics.png)

## Install

- [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode) — select **Install** or search for **VCL Config**.
- [Open VSX Registry](https://open-vsx.org/extension/gmm/gmm-varnish-vscode) — for VSCodium, Cursor, Windsurf, Gitpod and Eclipse Theia.
- [GMM Hub product page](https://gmmhub.net/products/vcl-config-vscode?utm_source=github&utm_medium=readme&utm_campaign=varnish-vscode).
- Prefer IntelliJ IDEA, WebStorm or another JetBrains IDE? The signed [VCL Config for JetBrains release](https://github.com/JuanTorchia/gmm-varnish-jetbrains/releases/latest) is available while the first JetBrains Marketplace listing completes review; see its [source](https://github.com/JuanTorchia/gmm-varnish-jetbrains).

Requires VS Code **1.110.0 or newer**. The language server supports VCL 4.0/4.1, Varnish Cache 7.7 and Vinyl Cache 9.0 targets.

## Features and examples

| Workflow | Try it | What it demonstrates |
| --- | --- | --- |
| Validation, completion, hover, symbols and formatting | [`examples/reverse-proxy/default.vcl`](examples/reverse-proxy/default.vcl) | A production-shaped origin, cache bypasses and response TTL policy. |
| Go to Definition for backends, ACLs, subroutines and includes | [`examples/includes/default.vcl`](examples/includes/default.vcl) | Split VCL with an included backend definition. |
| Common-mistake lint | [`examples/diagnostics/broken.vcl`](examples/diagnostics/broken.vcl) | Invalid returns, missing VMOD imports and variable-context errors. |
| Varnish → Vinyl Cache 9.0 checks | [`examples/migration/vinyl-9.vcl`](examples/migration/vinyl-9.vcl) | Removed and deprecated variables with actionable diagnostics. |
| Snippets and context-aware completion | [`examples/completion/starter.vcl`](examples/completion/starter.vcl) | Built-in subroutines, variables, actions and VMOD functions. |

Every example is commented for people and opened by the real extension host in CI. Expected diagnostics are asserted from `# EXPECT:` annotations; see the [examples guide](examples/README.md).

## What the extension understands

- TextMate syntax highlighting and snippets for `.vcl` files.
- Parse diagnostics for unbalanced blocks and missing VCL version declarations.
- Context-aware completion for built-in subroutines, return actions, VCL variables, and the `std` and `directors` VMODs.
- Return-action validation per built-in subroutine and read/write validation for request, backend and response variables.
- Hover documentation, document symbols and Go to Definition for backends, ACLs, subroutines and included files.
- Lint for deprecated syntax, missing VMOD imports, unknown functions and unused backends.
- Varnish-to-Vinyl 9 checks, including removed `beresp.storage_hint` and deprecated `req.ttl`.
- Document formatting and a **VCL: Restart Language Server** recovery command.

The upstream-derived robustness corpus covers 100 licensed programs from the Varnish Cache test suite. It is separate from the concise, user-facing examples above.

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
| `vcl.upgradeChecks` | `true` | Check VCL for Varnish to Vinyl Cache 9.0 breaking changes and deprecations. |
| `vcl.trace.server` | `"off"` | Language server trace level. |
<!-- settings:end -->

The Vinyl Cache 9.0 checks follow the [official migration notes](https://vinyl-cache.org/docs/trunk/whats-new/changes-9.0.html).

## FAQ and troubleshooting

### Why is a diagnostic different from `varnishd -C`?

Select the matching `vcl.target`. The extension performs fast, local static analysis and does not replace compilation against the exact VMODs installed on your server.

### Why does completion or navigation not appear?

Confirm the file uses the `.vcl` extension and the language mode is **VCL**. Run **VCL: Restart Language Server**, then check `vcl.completion.enable` and `vcl.validate.enable`.

### How do I debug the language server?

Set `vcl.trace.server` to `messages` or `verbose`, reproduce the problem, and copy the relevant output. Remove hostnames, secrets and internal paths before sharing it.

### Does the extension upload my configuration?

No. It collects no telemetry, contacts no configured backend, and analyzes files locally in the bundled language server.

## Community and security

- Ask usage questions in [Discussions](https://github.com/JuanTorchia/gmm-varnish-vscode/discussions).
- Report reproducible bugs with the [bug form](https://github.com/JuanTorchia/gmm-varnish-vscode/issues/new?template=bug.yml).
- Read [CONTRIBUTING](CONTRIBUTING.md), [SUPPORT](SUPPORT.md), [SECURITY](SECURITY.md), [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md) and the [changelog](CHANGELOG.md).

MIT © Juan Torchia / GMM Software Solutions.
