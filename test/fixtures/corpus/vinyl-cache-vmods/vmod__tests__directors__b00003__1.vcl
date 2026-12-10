vcl 4.1;

import std;
	import directors;

	sub vcl_init {
		new h1 = directors.hash();
		h1.add_backend(s1);
		h1.add_backend(s2, 1);
	}

	sub vcl_recv {
		if (req.method == "DELETE") {
			h1.remove_backend(s1);
			return(synth(204));
		}
		if (req.url == "/nohdr") {
			set req.backend_hint = h1.backend(req.http.Void);
		} else if (req.url == "/emptystring") {
			set req.backend_hint = h1.backend("");
		} else if (req.url == "/13") {
			set req.backend_hint = h1.backend(req.http.Void + "" + req.url);
		} else if (req.url == "/ip") {
			set req.backend_hint = h1.backend(std.ip("127.0.0.1", client.ip));
		} else {
			set req.backend_hint = h1.backend(req.url);
		}
		return (pass);
	}
