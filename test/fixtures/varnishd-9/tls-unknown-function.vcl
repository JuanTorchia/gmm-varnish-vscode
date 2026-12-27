vcl 4.1;

# EXPECT varnish-9.0: vcl-vmod-function
# EXPECT varnish-9.1: vcl-vmod-function
import tls;

backend default none;

sub vcl_deliver {
    set resp.http.X-TLS = tls.protocol();
}
