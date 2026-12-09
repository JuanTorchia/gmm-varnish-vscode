vcl 4.1;

sub vcl_backend_response {
		set beresp.http.ttl = beresp.ttl;
		set beresp.uncacheable = true;
	}
