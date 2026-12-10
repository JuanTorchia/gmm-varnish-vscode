vcl 4.1;

import std;

	sub vcl_recv {
		std.collect(req.http.foo);
	}
	sub vcl_hash {
		hash_data("/");
		return (lookup);
	}
	sub vcl_hit {
		if (req.url == "/obj") {
			std.collect(obj.http.foo);
		}
	}
	sub vcl_backend_fetch {
		std.collect(bereq.http.baz);
	}
	sub vcl_backend_response {
		std.collect(beresp.http.bar);
	}
	sub vcl_deliver {
		std.collect(resp.http.qux, "; ");
	}
