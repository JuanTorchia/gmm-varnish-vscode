vcl 4.1;

import vtc;

	sub vcl_recv {
		if (req.method == "PURGE") {
			return (purge);
		}
	}

	sub vcl_backend_response {
		set beresp.ttl = 0.01s;
		set beresp.grace = 0s;
		set beresp.keep = 10m;
		set beresp.http.was-304 = beresp.was_304;
	}

	sub vcl_backend_refresh {
		vtc.barrier_sync("${b1_sock}");
		vtc.barrier_sync("${b2_sock}");
		set beresp.http.valid = obj_stale.is_valid;
	}
