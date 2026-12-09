vcl 4.1;

# Ctrl/Cmd+click the path to open the included backend definition.
include "backends.vcl";

sub vcl_recv {
    set req.backend_hint = application;
    return (hash);
}
