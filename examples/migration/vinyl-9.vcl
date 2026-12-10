vcl 4.1;

# Select the Vinyl Cache 9.0 or 9.1 target to see the migration findings.
# EXPECT: vinyl-9-removed-variable vinyl-9-req-max-age vcl-read-only vcl-removed-function
import std;

sub vcl_recv {
    set req.ttl = 30s;
    # Removed in Varnish Cache 8.0: use std.integer(real=...).
    set req.http.X-Weight = std.real2integer(std.random(0, 10), 0);
    return (hash);
}

sub vcl_backend_response {
    set beresp.storage_hint = "default";
    return (deliver);
}
