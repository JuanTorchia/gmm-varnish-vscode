vcl 4.1;

import debug;
	import std;

	sub vcl_recv {
		if (req.http.rot13) {
			set req.filters = "rot13";
		}
		if (req.http.cache) {
			std.cache_req_body(1MB);
			if (req.http.wrong) {
				set req.filters += " rot13";
			}
		}
	}

	sub vcl_backend_fetch {
		if (bereq.http.back13) {
			set bereq.filters = "rot13 debug.pedantic";
		}
	}
