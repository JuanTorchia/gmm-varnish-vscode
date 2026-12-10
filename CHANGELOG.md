# Changelog

## 0.2.0 — 2026-12-10

- Add the Vinyl Cache 9.1 target (`vcl.target: vinyl-9.1`).
- Generate the VMOD catalog from the official `.vcc` files of Varnish Cache 7.7.3 and Vinyl Cache 9.0.2/9.1.0, with a weekly drift check.
- Recognize every `std` function, including `cache_req_body()`, `getenv()`, `syslog()`, `bytes()`, `fnmatch()`, `strftime()` and `ban()`, and stop accepting `itoa()`, `set_ip()`, `strlen()` and `suffix()`, which do not exist.
- Add `directors.fallback()`, `directors.shard_param()` and the `blob`, `cookie`, `h2`, `math`, `proxy`, `purge` and `unix` VMODs to completion, hover and validation, with signatures and object methods.
- Count backends added to a director with `.add_backend()`, selected with `bereq.backend`, or declared first as used.
- Report `std.collect_all()` and `vmod_math` on targets older than Vinyl Cache 9.1, and `std.real2integer()`, `std.real2time()`, `std.time2integer()` and `std.time2real()` on Vinyl Cache targets.
- Validate 135 more upstream programs that use bundled VMODs with zero diagnostics.

## 0.1.5 — 2026-12-09

- Link directly to the public VCL Config listing on JetBrains Marketplace.

## 0.1.4 — 2026-12-09

- Connect each documented feature to a realistic, commented VCL example.
- Verify every example and its expected diagnostics through the real VS Code extension host.
- Add complete installation, compatibility, settings, troubleshooting and community guidance.
- Align marketplace support links, repository metadata and issue intake.

## 0.1.3 — 2026-12-09

- Compile the corpus-test modules before validation in the Open VSX release workflow.

## 0.1.2 — 2026-12-09

- Validate 100 VCL programs extracted from the upstream Varnish Cache test suite.
- Remove false positives for `vcl_pipe`, custom subroutines, `directors.lookup()` and `std.time()`.
- Add a 5,100-line performance regression and test VS Code 1.110 plus stable.
- Update development dependencies to resolve the reviewed `glob` and `minimatch` advisories.

## 0.1.1 — 2026-12-09

- Update the bundled language server to 11.0.2 and `vscode-uri` to 3.2.0.
- Refresh TypeScript, ESLint, Node.js, and VS Code development tooling.
- Upgrade the dependency review action to v5.

## 0.1.0 — 2026-12-09

- Add VCL 4.0/4.1 and Vinyl Cache 9.0 syntax highlighting.
- Add diagnostics, completion, hover, symbols, formatting, and navigation for backends, ACLs, subroutines, and includes.
- Validate built-in subroutine return actions and VCL variable availability/read-write rules.
- Add `std` and `directors` VMOD lint.
- Add Varnish to Vinyl Cache 9.0 upgrade checks.
