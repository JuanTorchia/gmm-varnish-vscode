vcl 4.1;

import debug;
	import std;
	import vtc;

	backend dummy { .host = "${bad_backend}"; }

	sub vcl_recv {
		if (req.http.id) {
			debug.catflap(miss);
		} else if (req.http.get == "first") {
			debug.catflap(first);
		} else if (req.http.get == "last") {
			debug.catflap(last);
		} else if (req.http.novcfpass) {
			vtc.workspace_reserve(client, -1);
			return (pass);
		} else if (req.http.novcfmiss) {
			vtc.workspace_reserve(client, -1);
		} else if (req.http.vcfpass) {
			debug.catflap(first);
			return (pass);
		} else if (req.http.rollback) {
			debug.catflap(first);
			std.rollback(req);
			vtc.workspace_reserve(client, -1);
		} else {
			return (fail);
		}
		return (hash);
	}

	sub vcl_backend_error {
		if (bereq.http.novcfpass || bereq.http.vcfpass) {
			set beresp.status = 206;
			return (deliver);
		}
		if (! bereq.http.id) {
			return (deliver);
		}
		set beresp.status = 200;
		set beresp.ttl = 1s;
		set beresp.grace = 1m;
		set beresp.http.id = bereq.http.id;
	}

	sub vcl_deliver {
		if (req.http.restart) {
			unset req.http.restart;
			unset req.http.id;
			set req.http.novcfpass = "yes";
			return (restart);
		}
	}
