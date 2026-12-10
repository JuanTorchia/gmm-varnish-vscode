vcl 4.1;

import std;
	import debug;
	import vtc;

	backend dummy None;

	sub vcl_init {
		new s1 = debug.dyn_uds("${s1_sock}");
	}

	sub vcl_recv {
		if (req.method == "SWAP") {
			s1.refresh(req.http.X-Path);
			return (synth(200));
		}
	}

	sub vcl_backend_fetch {
		set bereq.backend = s1.backend();
		# hot swap has happened
		vtc.barrier_sync("${b1_sock}");
		if (std.healthy(bereq.backend)) {
			return(abandon);
		} else {
			set bereq.backend = s1.backend();
		}
	}
