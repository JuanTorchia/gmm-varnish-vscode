vcl 4.1;

# EXPECT varnish-9.1: vcl-removed-function vcl-removed-function
backend default none;

sub vcl_synth {
    synthetic("hello");
    return (deliver);
}

sub vcl_backend_error {
    synthetic("hello");
    return (deliver);
}
