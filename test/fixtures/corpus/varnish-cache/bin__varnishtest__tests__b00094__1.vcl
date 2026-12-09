vcl 4.1;

sub vcl_backend_response {
		set beresp.ttl = 1ms;
		set beresp.grace = 0s;
		set beresp.keep = 10m;
		set beresp.http.was-304 = beresp.was_304;
	}

	sub vcl_backend_refresh {
		if (bereq.http.stale) {
			return (obj_stale);
		} else if (bereq.http.beresp) {
			return (beresp);
		}
	}
