vcl 4.1;

# A small production-shaped cache in front of an application server.
backend origin {
    .host = "127.0.0.1";
    .port = "8080";
}

sub vcl_recv {
    set req.backend_hint = origin;
    if (req.method != "GET" && req.method != "HEAD") {
        return (pass);
    }
    return (hash);
}

sub vcl_backend_response {
    set beresp.ttl = 5m;
    set beresp.grace = 30s;
    return (deliver);
}
