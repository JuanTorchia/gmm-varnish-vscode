vcl 4.1;

import std;

	sub vcl_backend_refresh {
		set beresp.http.Cache-Control = "s-maxage=10, stale-while-revalidate=42";
		std.rfc_ttl();
	}

	sub vcl_backend_response {
		if (beresp.status == 202) {
			set beresp.status = 200;
			std.rfc_ttl();
			set beresp.status = 202;
		}
		# avoid zero ttl which is uncacheable
		set beresp.ttl += 0.001s;
	}
