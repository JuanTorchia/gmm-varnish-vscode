vcl 4.1;

sub vcl_backend_response {
	    set beresp.http.Foo = "bar";
	    set beresp.status = 523;
	    set beresp.reason = "not ok";
	    set beresp.uncacheable = true;
	    set beresp.ttl = 0s;
	    return (deliver);
	}
