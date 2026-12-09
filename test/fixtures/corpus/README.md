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
