vcl 4.1;

import std;
import directors;

backend origin {
    .host = "127.0.0.1";
    .port = "8080";
}

acl purge {
    "localhost";
    "192.0.2.0"/24;
}

sub vcl_recv {
    if (req.method == "PURGE" && client.ip ~ purge) {
        return (purge);
    }
    set req.backend_hint = origin;
    return (hash);
}

sub vcl_backend_response {
    set beresp.ttl = 5m;
    return (deliver);
}
