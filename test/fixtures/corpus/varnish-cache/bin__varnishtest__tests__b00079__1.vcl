vcl 4.1;

sub vcl_backend_response {
		set beresp.ttl = 1ms;
		set beresp.grace = 0s;
		set beresp.keep = 1m;
		set beresp.http.was-304 = beresp.was_304;
	}
