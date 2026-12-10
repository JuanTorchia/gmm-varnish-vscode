vcl 4.1;

import debug;
	import std;

	sub vcl_recv {
		if (req.http.cached) {
			std.cache_req_body(1KB);
		}
	}

	sub vcl_backend_fetch {
		if (bereq.http.body) {
			debug.body_string(bereq.http.body);
			set bereq.backend = s2;
		}
		set bereq.filters = "debug.string";
		if (bereq.http.chunked) {
			set bereq.filters += " debug.chunked";
		}
		set bereq.filters += " debug.pedantic";
	}
