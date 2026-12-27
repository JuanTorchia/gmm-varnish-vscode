vcl 4.1;

# EXPECT varnish-9.0: vcl-version
backend default none;

sub vcl_req_range {
    if (req.url ~ "^/video/") {
        return (pass);
    }
}
