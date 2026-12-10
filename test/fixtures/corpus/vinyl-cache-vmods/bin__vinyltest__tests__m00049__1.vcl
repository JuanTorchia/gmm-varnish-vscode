vcl 4.1;

import debug;
	import std;

	sub vcl_recv {
		if (req.http.cached) {
			std.cache_req_body(1KB);
		}
	}

	sub vcl_backend_fetch {
		set bereq.filters = "rot13";
		if (bereq.http.chunked) {
			set bereq.filters += " debug.chunked";
		}
		set bereq.filters += " debug.pedantic";
	}
