vcl 4.1;

import debug;
	import std;

	backend dummy { .host = "${bad_ip}"; }

	sub vcl_init {
		new d = debug.director();
	}

	sub vcl_recv {
		if (req.url == "/healthy") {
			if (std.healthy(d.fail())) {
				return (synth(200));
			} else {
				return (synth(404));
			}
		}
		set req.backend_hint = d.fail();
	}
