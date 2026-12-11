# VCL corpus

`varnish-cache/` contains 100 VCL programs extracted from successful `-vcl` and
`-vcl+backend` commands in the upstream Varnish Cache test suite at commit
`0038dd19804fd92cd8bd4bfe92e5a515a57d5e8e`. `sources.json` maps each generated
fixture to its `.vtc` source. Varnish Cache uses the included two-clause BSD
license.

Regenerate the corpus from an upstream checkout with:

```sh
node scripts/import-varnish-corpus.cjs /path/to/varnish-cache test/fixtures/corpus/varnish-cache 100
```

`vinyl-cache-vmods/` contains the 135 VCL programs from `bin/vinyltest/tests/d*.vtc`,
`bin/vinyltest/tests/m*.vtc` and `vmod/tests/*.vtc` in Vinyl Cache `vinyl-cache-9.1.0`
that import a bundled VMOD (`std`, `directors`, `blob`, `cookie`, `h2`, `math`,
`proxy`, `purge` or `unix`). Vinyl Cache uses the included two-clause BSD license.

```sh
node scripts/import-varnish-corpus.cjs /path/to/vinyl-cache test/fixtures/corpus/vinyl-cache-vmods all std,directors,blob,cookie,h2,math,proxy,purge,unix
```

`vinyl-cache-9.1/` contains the 14 VCL programs from Vinyl Cache `vinyl-cache-9.1.0` that use
the variables, subroutines or methods added in 9.1 (or `resp.storage` / `obj.uncacheable`).

```sh
node scripts/import-varnish-corpus.cjs /path/to/vinyl-cache test/fixtures/corpus/vinyl-cache-9.1 all - req0.,beresp.esi_,resp.esi_include_onerror,obj.hfm,obj.hfp,obj.uncacheable,resp.storage,vcl_beresp_http10,QUERY
```
