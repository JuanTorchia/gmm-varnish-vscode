vcl 4.1;

sub vcl_backend_response {
		set beresp.ttl = 0.01s;
		set beresp.grace = 0s;
		set beresp.keep = 10m;
		set beresp.http.was-304 = beresp.was_304;
	}

	sub vcl_backend_fetch {
		set bereq.http.if-none-match = "abcd";
	}

	sub vcl_refresh_status {
		return;
	}
