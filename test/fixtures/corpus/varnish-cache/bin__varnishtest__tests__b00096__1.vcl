vcl 4.1;

import vtc;

	sub vcl_recv {
		if (req.http.stale) {
			set req.backend_hint = s2;
		}
	}

	sub vcl_backend_response {
		set beresp.ttl = 0.01s;
		set beresp.grace = 0s;
		set beresp.keep = 10m;
		if (bereq.http.stale) {
			vtc.barrier_sync("${b1_sock}");
		}
	}

	sub vcl_backend_refresh {
		return (beresp);
	}

	sub vcl_deliver {
		if (!req.http.stale) {
			vtc.barrier_sync("${b2_sock}");
		}
	}
