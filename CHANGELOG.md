# Changelog

## Unreleased

### Diagnostics

- Add **Report false positive** to the quick fix menu of every diagnostic. It opens a GitHub issue form in the browser with the rule ID, the extension version and the `vcl.target` release, and nothing from your file. It comes after the other quick fixes and is never the preferred one.

## 0.6.1 - 2026-12-31

### Security

- Update the root and client lockfiles from `minimatch` 11.0.12 to 11.0.31, fixing GHSA-p9q2-3w37-w9wr.
- Update the root development-tooling override from `glob` 14.0.6 to 15.0.14, fixing GHSA-hp5p-9wvv-f553, GHSA-c2rc-mfgr-7g6v, GHSA-ph72-6qx5-m2gq and GHSA-w4g8-mp59-hhc3 across the Mocha and Jest dependency chains.
- This emergency patch bypasses the Monday release cadence because the disclosed advisories affect the locked development-tooling graph in 0.6.0. The VSIX does not bundle these root development dependencies. Completed checks include npm 12 clean installs and audits, lint, type-checking, 141 unit and corpus tests, Varnish 9.0/9.1 checks, VS Code 1.110 and stable integration tests, build and VSIX inspection, CI on Linux, macOS and Windows, dependency review, CodeQL and VMOD catalog drift on the tagged commit. No release checks were omitted.

## 0.6.0 - 2026-12-28

### Varnish Cache 9

- Add the `varnish-9.0` and `varnish-9.1` values to `vcl.target`. The official `varnish` Docker image runs Varnish Cache 9.1: select `varnish-9.1` for it.
- On `varnish-9.1`, report the removed `synthetic()` action, with a quick fix, and accept `sub vcl_req_range`.
- Apply the upgrade checks and new variables of the 9.x releases to the Varnish Cache 9 targets as well as to Vinyl Cache 9.
- Add the `tls` VMOD of Varnish Cache 9 (`tls.is_tls()`, `tls.version()`, `tls.cipher()`, `tls.ja3()` and the rest) to completion, hover and validation. It is reported on Vinyl Cache and on older targets.

### Diagnostics and hover

- Messages about newer features name the release you need for the selected project, or both when either has the feature: `req0.url requires Varnish Cache 9.1 or Vinyl Cache 9.1.`
- Hover shows the missing descriptions of `std.rfc_ttl()` and the `h2` functions.

### Formatter

- Indent the continuation lines of a condition or call split over several lines, instead of flattening them to the column of the statement.
- Use tabs when the editor is set to indent with tabs. Format Document always wrote spaces before.

### Appearance

- New extension icon.

## 0.5.7 — 2026-12-21

- The extension no longer turns off in Restricted Mode. VS Code disabled it entirely in an untrusted workspace because it did not declare Workspace Trust support, so a repository opened without trusting it lost syntax highlighting, diagnostics, hovers and completion. The extension runs no programs and opens no connections, so it now declares full support for untrusted workspaces and works the same there.
- The manifest declares Workspace Trust support, and a test fails if the extension or its language server starts running programs or opening connections, so that support is reviewed again.

## 0.5.6 — 2026-12-21

- Resolve `include +glob "./conf.d/*.vcl";` (Varnish 7.0 and later) relative to the including file and its parent folders. Files it matches no longer get a false `Add a VCL version declaration` warning and see the imports and backends of the rest of the program.

## 0.5.5 — 2026-12-20

- Rename the Marketplace and Open VSX listing to **Varnish VCL Config**. The description, keywords, commands, settings and the extension ID `gmm.gmm-varnish-vscode` do not change.

## 0.5.4 — 2026-12-19

- Stop reporting false brace errors when a `{` or `}` sits in a string, a long string `{"..."}`, inline C or a `//` or `/* */` comment, or after a `#` inside a string such as `"\#"`. About one in eleven public VCL files hit this, including laradock and the widely copied mattiasgeniar templates.
- Add the Varnish Cache 8.0 target (`vcl.target: varnish-8.0`).
- Accept `vcl_backend_refresh` with `return (merge)`, `return (obj_stale)` and `return (beresp)`, the read-only `obj_stale.*` variables and `beresp.was_304` on Varnish Cache 8.0 and Vinyl Cache 9.0/9.1, and report them on older targets.
- Warn about `sub vcl_*` names the selected target does not define, such as a misspelled `vcl_recive`, which varnishd rejects, and suggest the closest built-in subroutine.
- Check return actions against the selected target: `return (miss)` in `vcl_hit` is valid on VCL 4.1, `return (fetch)` on VCL 4.0 and 4.1, and neither on later releases. Built-in helper subroutines such as `vcl_req_host` or `vcl_beresp_stale` are checked like the state that calls them.
- Generate the built-in subroutines and return actions of every target from the upstream `builtin.vcl` and reference, and validate each upstream `builtin.vcl` with zero diagnostics.

## 0.5.3 — 2026-12-17

- Rename the Marketplace and Open VSX listing to **VCL Language Support for Varnish and Vinyl Cache** and rewrite its description and keywords so searches for Varnish, VCL and Vinyl Cache find it. Commands and settings keep the **VCL Config** name, and the extension ID `gmm.gmm-varnish-vscode` does not change.

## 0.5.2 — 2026-12-17

- Report the `synthetic()` action, which Vinyl Cache 9.1 removed, as an error on the `vinyl-9.1` target, with a quick fix that replaces it with `set resp.body += "...";` in `vcl_synth` or `set beresp.body += "...";` in `vcl_backend_error`.
- Warn about ACL entries written as `"::ffff:192.0.2.1"` or `"::192.0.2.1"` on the `vinyl-9.1` target: Vinyl Cache 9.1 rewrites such addresses to IPv4, so these entries no longer match.

## 0.5.1 — 2026-12-13

- Accept `return (vcl(label))` in `vcl_recv` and `return (fail)` in `vcl_hash` and `vcl_purge`, as the Vinyl Cache 9.1 `vcl-step` reference lists, instead of warning about them.
- Highlight `//` comments: a quote inside one no longer turns the rest of the file into a string.
- Highlight long strings `{"..."}` and `"""..."""` across lines, end plain strings at the end of their line, and stop treating backslashes as escapes, which VCL does not have.
- Highlight inline C `C{ ... }C` blocks as embedded C.
- Highlight durations in weeks (`w`) and years (`y`) and sizes in terabytes (`TB`).
## 0.5.0 — 2026-12-13

- Add **VCL Config: Star on GitHub / Report an Issue** to the Command Palette, which opens the repository, a new issue or Discussions.
- After at least five days with a VCL file validated without errors over two weeks, occasionally ask for a rating or a GitHub star: never in the first session, at most twice, with **Later** and **Don't ask again**. **Rate** opens the VS Code Marketplace in VS Code and Open VSX in other editors. Turn it off with `vcl.ratingPrompt.enabled`. No telemetry.
- Link the GitHub repository and a stars badge at the top of the README.

## 0.4.0 — 2026-12-13

- Validate files split with `include` as one program: an index of the workspace's `.vcl` files (up to 1 MiB each) knows which main file includes each fragment.
- Stop asking included files for a `vcl 4.1;` declaration, which the Vinyl Cache 9.1 reference says they do not need.
- Accept VMOD calls in included files when the main file or another file of the program imports the VMOD.
- Count a backend as selected when any file of the program selects it, and treat the first backend of the whole program as the implicit default.
- Do not report missing imports or unused backends in a fragment whose main file is not in the workspace.

## 0.3.0 — 2026-12-11

- Fix the formatter adding a line break at the end of the file on every run: formatting is now idempotent and ends with exactly one line break.
- Keep the contents of long strings (`{"..."}`, `"""..."""`), inline C and block comments byte for byte when formatting, so a `probe` `.request` is no longer re-indented or collapsed.
- Ignore braces inside strings and comments when indenting.
- Highlight `req0.*` and add the Vinyl Cache 9.1 variables `req0.method`, `req0.url`, `req0.proto`, `req0.http.*`, `beresp.esi_disable_xml_check`, `beresp.esi_ignore_https`, `beresp.esi_ignore_other_elements`, `beresp.esi_remove_bom`, `resp.esi_include_onerror` and `resp.storage` (in `vcl_synth`) to completion, hover and validation, and report them on older targets.
- Complete and document the `obj.hfm`, `obj.hfp` and `obj.uncacheable` ban variables inside `ban("...")`, and report them on targets older than Vinyl Cache 9.1.
- Validate return actions and variables in the built-in `vcl_beresp_http10` subroutine like in `vcl_backend_response`.
- Complete HTTP methods in `req.method` comparisons, including `QUERY` on Vinyl Cache 9.1.
- Accept `return (error)` in `vcl_backend_fetch` and `return (pass)` / `return (error)` in `vcl_backend_response`, and fix where `req.backend_hint`, `req.max_age`, `req.hash_*`, `bereq.method`, `bereq.retry_connect` and `beresp.uncacheable` are available, following the Vinyl Cache 9.1 reference.
- Validate 14 more upstream Vinyl Cache 9.1 programs with zero diagnostics, and format every corpus program idempotently.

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
