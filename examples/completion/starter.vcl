vcl 4.1;

# Try completion after `req.` or inside `return (`.
backend origin {
    .host = "127.0.0.1";
    .port = "8080";
}

sub vcl_recv {
    set req.backend_hint = origin;
    return (hash);
}
