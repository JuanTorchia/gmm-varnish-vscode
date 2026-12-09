vcl 4.1;

import directors;

	sub vcl_init {
		new bar = directors.random();
		bar.add_backend(directors.lookup("s1"), 1);
	}

	sub vcl_recv {
		set req.backend_hint = bar.backend();
		return (pass);
	}

	sub vcl_backend_response {
		set beresp.http.X-Director-Name = bereq.backend;
		set beresp.http.X-Backend-Name = beresp.backend;
	}
