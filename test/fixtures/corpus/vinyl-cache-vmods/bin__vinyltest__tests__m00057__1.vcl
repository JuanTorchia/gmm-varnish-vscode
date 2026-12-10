vcl 4.1;

import purge;

	sub vcl_hit {
		if (req.http.purge) {
			set req.http.npurged = purge.soft();
			return (synth(200));
		}
	}

	sub vcl_backend_response {
		set beresp.grace = 3s;
		set beresp.keep = 10s;
	}

	sub vcl_synth {
		set resp.http.npurged = req.http.npurged;
	}
