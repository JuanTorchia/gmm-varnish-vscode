vcl 4.1;

import std;

	sub vcl_recv {
		std.collect_all(req);
		return (pass);
	}
	sub vcl_backend_response {
		std.collect_all(beresp);
	}
