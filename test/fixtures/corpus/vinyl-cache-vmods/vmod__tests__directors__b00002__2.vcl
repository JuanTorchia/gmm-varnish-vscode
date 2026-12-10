vcl 4.1;

import directors;

	sub vcl_init {
		new foo = directors.random();
		foo.add_backend(s1, 1);
		foo.add_backend(s2, 1);
	}

	sub vcl_recv {
		if (req.method == "DELETE") {
			foo.remove_backend(s1);
			return(synth(204));
		}
		set req.backend_hint = foo.backend();
		return (pass);
	}

	sub vcl_backend_response {
		set beresp.http.where = bereq.backend + "-->" + beresp.backend;
	}
