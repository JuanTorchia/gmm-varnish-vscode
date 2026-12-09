vcl 4.1;

import std;

	sub vcl_recv {
		# When we know in vcl_recv that we will have no grace, it is now
		# possible to signal this to the lookup function:
		if (req.http.X-no-grace) {
			set req.grace = 0s;
		}
		if (req.http.X-but-grace) {
			unset req.grace;
		}
		set req.http.req-grace = req.grace;
	}
	sub vcl_hit {
		set req.http.X-grace = obj.grace;
	}
	sub vcl_backend_response {
		set beresp.ttl = 1ms;
		set beresp.grace = 1m;
		if (bereq.is_bgfetch) {
			set beresp.http.X-was-bgfetch = "1";
		}
	}
	sub vcl_deliver {
		if (req.http.X-grace) {
			set resp.http.X-grace = req.http.X-grace;
			set resp.http.X-req-grace = req.grace;
		}
	}
