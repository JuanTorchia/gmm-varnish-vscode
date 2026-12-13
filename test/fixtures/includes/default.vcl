vcl 4.1;

import std;

include "backends.vcl";
include "lib/normalize.vcl";

sub vcl_recv {
    call normalize_host;
    if (req.url ~ "^/api/") {
        set req.backend_hint = api;
    }
}
