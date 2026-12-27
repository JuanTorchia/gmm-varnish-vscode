vcl 4.1;

# EXPECT varnish-9.0: vcl-reserved-subroutine
# EXPECT varnish-9.1: vcl-reserved-subroutine
backend default none;

sub vcl_recive {
    return (hash);
}
