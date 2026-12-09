vcl 4.1;

# Select the Vinyl Cache 9.0 target to see both migration findings.
# EXPECT: vinyl-9-removed-variable vinyl-9-req-max-age vcl-read-only
sub vcl_recv {
    set req.ttl = 30s;
    return (hash);
}

sub vcl_backend_response {
    set beresp.storage_hint = "default";
    return (deliver);
}
