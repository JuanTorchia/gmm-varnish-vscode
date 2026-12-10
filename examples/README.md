# VCL Config examples

These examples are intentionally small enough to study and realistic enough to adapt. Open this folder in VS Code, install VCL Config, and choose the target described in each file.

- `reverse-proxy/default.vcl`: cache bypasses, origin selection and response TTLs.
- `directors/default.vcl`: a fallback director with `std` request-body caching, `getenv`, `syslog` and `bytes`.
- `includes/default.vcl`: navigation through an `include` into `backends.vcl`.
- `diagnostics/broken.vcl`: deliberately invalid VCL with expected diagnostic codes.
- `migration/vinyl-9.vcl`: Varnish patterns that need attention before Vinyl Cache 9.0, including removed `std` functions.
- `completion/starter.vcl`: safe scratch file for completion, hover and snippets.

Lines beginning with `# EXPECT:` are read by the integration suite. Do not remove an expected diagnostic without updating the example and its assertion together.
