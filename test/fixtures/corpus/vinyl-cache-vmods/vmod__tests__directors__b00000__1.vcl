vcl 4.1;

import directors;
	import std;

	sub vcl_init {
		new rr = directors.round_robin();
		rr.add_backend(s1);
		rr.add_backend(s2);
		rr.add_backend(s3);
		rr.add_backend(s4);
	}

	sub vcl_recv {
		if (req.method == "DELETE") {
			rr.remove_backend(s1);
			rr.remove_backend(s2);
			rr.remove_backend(s3);
			return(synth(204));
		}
	}

	sub vcl_deliver {
		set resp.http.healthy = std.healthy(rr.backend());
	}

	sub vcl_backend_fetch {
		set bereq.backend = rr.backend();
	}
