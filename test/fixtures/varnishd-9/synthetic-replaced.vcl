vcl 4.1;

backend default none;

sub vcl_synth {
    set resp.body += "hello";
    return (deliver);
}

sub vcl_backend_error {
    set beresp.body += "hello";
    return (deliver);
}
