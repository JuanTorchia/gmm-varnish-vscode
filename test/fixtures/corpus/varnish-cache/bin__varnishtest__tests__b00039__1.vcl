vcl 4.1;

sub vcl_backend_response {
		set beresp.ttl = 2s;
		set beresp.grace = 20s;
		set beresp.keep = 1m;
		set beresp.http.was-304 = beresp.was_304;
	}
