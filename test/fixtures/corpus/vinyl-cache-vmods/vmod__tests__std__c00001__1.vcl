vcl 4.1;

import std;

	sub vcl_recv {
		if (req.url == "/foo") {
			set req.http.foobar = "bar";
		}
	}

	sub vcl_deliver {
		if (resp.status == 400) {
			std.rollback(resp);
			std.rollback(req);
			set req.url = "/bar";
			return (restart);
		}
	}
