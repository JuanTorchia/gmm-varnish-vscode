vcl 4.1;

import purge;
	import std;

	sub vcl_hit {
		if (req.http.purge) {
			set req.http.npurged = purge.soft(
			    grace = std.duration(req.http.grace, -1s),
			    keep = std.duration(req.http.keep, -1s));
			return (synth(200));
		}
	}

	sub vcl_backend_response {
		set beresp.ttl = 1y;
		set beresp.grace = 1y;
		set beresp.keep = 1y;
	}

	sub vcl_synth {
		set resp.http.npurged = req.http.npurged;
	}
