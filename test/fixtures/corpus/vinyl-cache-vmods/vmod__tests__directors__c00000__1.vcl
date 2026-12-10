vcl 4.1;

import directors;

	sub vcl_init {
		new foo = directors.random();
		foo.add_backend(s1, 1);
		foo.add_backend(s2, 1);
		foo.add_backend(s3, 1);
		foo.add_backend(s4, 1);
	}

	sub vcl_recv {
		return(pass);
	}

	sub vcl_backend_fetch {
		set bereq.backend = foo.backend();
	}
