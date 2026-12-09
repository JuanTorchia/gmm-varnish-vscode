vcl 4.1;

backend dummy { .host = "${bad_backend}"; }

	sub vcl_recv {
	       return (restart);
	}

	sub vcl_synth {
		# when we end up here, we have _exceeded_ the number
		# allowed restarts
		if (req.restarts == 3) {
			set resp.status = 200;
			set resp.reason = "restart=3";
		} elsif (req.restarts > 3) {
			set resp.status = 501;
			set resp.reason = "restart>3";
		} elsif (req.restarts < 3) {
			set resp.status = 500;
			set resp.reason = "restart<3";
		}
	}
