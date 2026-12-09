vcl 4.1;

# Deliberate mistakes for learning and CI assertions.
# EXPECT: vcl-vmod-import vcl-variable-context vcl-return-action
sub vcl_recv {
    set beresp.ttl = 10m;
    set req.http.X-Debug = std.toupper("yes");
    return (deliver);
}
