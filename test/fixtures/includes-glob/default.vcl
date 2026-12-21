vcl 4.1;

import std;

include +glob "./conf.d/*.vcl";

sub vcl_recv {
    call normalize_host;
    if (req.url ~ "^/api/") {
        set req.backend_hint = api;
    }
}
