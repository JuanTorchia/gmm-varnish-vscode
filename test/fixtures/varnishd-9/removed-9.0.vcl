vcl 4.0;

# EXPECT varnish-9.0: vinyl-9-removed-variable vcl-read-only vcl-removed-function
# EXPECT varnish-9.1: vinyl-9-removed-variable vcl-read-only vcl-removed-function
import std;

backend default none;

sub vcl_backend_response {
    set beresp.storage_hint = "default";
    set beresp.http.X-Weight = std.real2integer(1.5, 0);
}
