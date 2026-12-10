vcl 4.1;

import directors;
	import std;

	sub vcl_init {
		new foo = directors.random();
		foo.add_backend(s1, 1);
		foo.add_backend(s1, 1);
	}

	sub vcl_backend_fetch {
		set bereq.backend = foo.backend();
	}

	sub vcl_backend_response {
		set beresp.http.where = bereq.backend + "-->" + beresp.backend;
		set beresp.http.health = std.healthy(foo.backend());
	}
