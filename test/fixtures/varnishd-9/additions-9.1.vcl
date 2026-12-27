vcl 4.1;

# EXPECT varnish-9.0: vcl-version vcl-version vcl-version vcl-version vcl-version vcl-version
import math;
import std;

backend default none;

sub vcl_recv {
    if (req0.method == "QUERY") {
        std.collect_all(req);
    }
}

sub vcl_backend_response {
    set beresp.esi_ignore_https = true;
}

sub vcl_deliver {
    set resp.esi_include_onerror = true;
    set resp.http.X-Pi = math.strfromd("%.2f", 3.142);
}
