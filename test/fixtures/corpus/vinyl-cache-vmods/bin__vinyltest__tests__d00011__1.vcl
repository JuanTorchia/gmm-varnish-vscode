vcl 4.1;

import std;
	import debug;
	import vtc;

	backend dummy { .host = "${bad_backend}"; }

	sub vcl_init {
		new s1 = debug.dyn("${s1_addr}", "${s1_port}");
	}

	sub vcl_recv {
		if (req.method == "SWAP") {
			s1.refresh(req.http.X-Addr, req.http.X-Port);
			return (synth(200));
		}
	}

	sub vcl_backend_fetch {
		set bereq.backend = s1.backend();
		# hot swap should happen while we sleep
		vtc.sleep(3s);
		if (std.healthy(bereq.backend)) {
			return(abandon);
		} else {
			set bereq.backend = s1.backend();
		}
	}
