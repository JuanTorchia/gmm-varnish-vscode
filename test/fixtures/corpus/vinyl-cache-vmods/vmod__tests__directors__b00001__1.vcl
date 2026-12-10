vcl 4.1;

import std;
	import directors;

	sub vcl_init {
		new fb1 = directors.fallback();
		fb1.add_backend(s1);
		fb1.add_backend(s2);
		fb1.add_backend(s3);
	}

	sub vcl_recv {
		if (req.method == "DELETE") {
			fb1.remove_backend(s2);
			return(synth(204));
		}
		return (pass);
	}

	sub vcl_deliver {
		set resp.http.health = std.healthy(fb1.backend());
	}

	sub vcl_backend_fetch {
		set bereq.backend = fb1.backend();
		set bereq.http.resolved = bereq.backend.resolve();
	}
