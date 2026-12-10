vcl 4.1;

# Fail over between two origins and cache POST bodies so they can be retried.
# Every call below comes from the bundled std and directors VMODs: no diagnostics.
import directors;
import std;

backend a {
    .host = "10.0.0.10";
    .port = "8080";
}

backend b {
    .host = "10.0.0.11";
    .port = "8080";
}

sub vcl_init {
    new origin = directors.fallback();
    origin.add_backend(a);
    origin.add_backend(b);
}

sub vcl_recv {
    set req.backend_hint = origin.backend();
    if (req.method == "POST" && !std.cache_req_body(std.bytes(std.getenv("MAX_BODY", "1MB"), 1MB))) {
        std.syslog(180, "request body too large: " + req.url);
        return (synth(413));
    }
    if (req.http.Content-Length && std.bytes(req.http.Content-Length, 0B) > 10MB) {
        return (synth(413));
    }
    return (hash);
}
