vcl 4.1;

import std;

	backend dummy { .host = "${bad_backend}"; }

	sub vcl_recv {
		return(synth(200));
	}

	sub vcl_synth {
		set resp.http.X-FOO = std.getenv("FOO");
		set resp.http.X-PATH = std.getenv("PATH");
		set resp.http.X-unset = std.getenv(req.http.unset);
		if (std.getenv("doesnotexist")) {
			set resp.http.X-eval = "true";
		} else {
			set resp.http.X-eval = "false";
		}
		set resp.http.X-fallback = std.getenv("doesnotexist", fallback="def-val");
	}
