vcl 4.1;

import std;
	import vtc;

	sub vcl_recv {
		set req.http.fetch = "Fetch value " + req.restarts;
	}

	sub vcl_deliver {
		if (req.restarts == 0) {
			std.rollback(req);
			set req.http.response = "123";
			set req.http.response2 = "Another response";
			if (req.url == "/9") {
				vtc.workspace_alloc(client, -200);
			} else if (req.url == "/10") {
				vtc.workspace_alloc(client, -10);
				std.rollback(req);
			}
			return (restart);
		}
		set resp.http.fetch = req.http.fetch;
		set resp.http.response = req.http.response;
		set resp.http.response2 = req.http.response2;
	}
