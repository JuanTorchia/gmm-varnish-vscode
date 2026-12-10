vcl 4.1;

import std;

	sub vcl_backend_fetch {
		if (bereq.url == "/baz") {
			set bereq.http.foobar = "qux";
		}
	}

	sub vcl_backend_response {
		if (beresp.status == 400) {
			std.rollback(beresp);
			std.rollback(bereq);
			set bereq.url = "/qux";
			return (retry);
		}
	}
