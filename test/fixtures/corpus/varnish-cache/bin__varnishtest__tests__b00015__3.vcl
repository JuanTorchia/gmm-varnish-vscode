vcl 4.1;

sub vcl_backend_response {
		if (beresp.status == 502) {
			set beresp.ttl = 10m;
		}
	}
