# VCL Config

Varnish Configuration Language support for VS Code, VSCodium, and compatible editors. The extension understands VCL 4.0/4.1 and checks migrations to Vinyl Cache 9.0 while you edit.

![VCL diagnostics](docs/images/diagnostics.png)

## Features

- TextMate syntax highlighting for `.vcl` files.
- Parse diagnostics for unbalanced blocks and missing VCL version declarations.
- Context-aware completion for built-in subroutines, return actions, VCL variables, and the `std` and `directors` VMODs.
- Validation of return actions per built-in subroutine.
- Variable availability and read/write validation for `req`, `bereq`, `beresp`, `resp`, and `obj`.
- Hover documentation for variables and built-in subroutines.
- Go to Definition for backends, ACLs, subroutines, and included files.
- Common-mistake lint: deprecated VCL syntax, missing VMOD imports, unknown built-in VMOD functions, unused backends, and writes to read-only variables.
- Varnish to Vinyl Cache 9.0 checks, including removed `beresp.storage_hint` and deprecated `req.ttl`.
- Document formatting and starter snippets.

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

## Supported runtimes

- Varnish VCL 4.0 and 4.1
- Varnish Cache 7.7
- Vinyl Cache 9.0

The Vinyl Cache 9.0 migration checks follow the [official release notes](https://vinyl-cache.org/docs/trunk/whats-new/changes-9.0.html).

## Privacy

VCL Config does not collect telemetry and does not send configuration files anywhere. Analysis runs locally in the bundled language server.

## JetBrains

The same language server is available as [VCL Config for JetBrains](https://github.com/JuanTorchia/gmm-varnish-jetbrains).

## License

MIT © Juan Torchia / GMM Software Solutions.
