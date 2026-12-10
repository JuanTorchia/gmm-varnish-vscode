vcl 4.1;

import purge;

	sub vcl_recv {
		if (req.method ~ "PURGE") {
			return (hash);
		}
	}

	sub my_purge {
		if (req.method == "PURGE") {
			set req.http.purged = purge.hard();
		}
		else {
			set req.http.purged = purge.soft();
		}
		if (req.http.purged == "0") {
			return (synth(404));
		}
		else {
			return (synth(200));
		}
	}

	sub vcl_hit {
		if (req.method ~ "PURGE") { call my_purge; }
	}

	sub vcl_miss {
		if (req.method ~ "PURGE") { call my_purge; }
	}

	sub vcl_synth {
		if (req.method ~ "PURGE") {
			set resp.http.purged = req.http.purged;
			return (deliver);
		}
	}

	sub vcl_backend_response {
		set beresp.http.X-Vinyl-Be = bereq.xid;
	}
