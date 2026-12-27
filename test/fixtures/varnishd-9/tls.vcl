vcl 4.1;

import tls;

backend default none;

sub vcl_recv {
    if (!tls.is_tls()) {
        return (synth(426));
    }
    set req.http.X-JA3 = tls.ja3();
}

sub vcl_backend_response {
    set beresp.http.X-Backend-TLS = tls.version();
}

sub vcl_deliver {
    set resp.http.X-TLS = tls.version() + " " + tls.cipher() + " " + tls.alpn();
    set resp.http.X-SNI = tls.authority();
    set resp.http.X-Cert = tls.cert_key() + " " + tls.cert_sign();
}
