vcl 4.1;

sub vcl_backend_response {
		if (beresp.status >= 500 && bereq.is_bgfetch) {
			return (abandon);
		}
		if (beresp.status >= 400) {
			set beresp.ttl = 1m;
		} else {
			set beresp.ttl = 1ms;
		}
		set beresp.grace = 1m;
	}
