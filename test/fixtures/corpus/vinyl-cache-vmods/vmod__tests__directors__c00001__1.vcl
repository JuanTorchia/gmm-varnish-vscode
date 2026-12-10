vcl 4.1;

import directors;

	sub vcl_init {
		new rr1 = directors.round_robin();
		rr1.add_backend(s1);
		rr1.add_backend(s2);

		new rr2 = directors.round_robin();
		rr2.add_backend(s3);
		rr2.add_backend(s4);

		new fb = directors.fallback();
		fb.add_backend(rr1.backend());
		fb.add_backend(rr2.backend());
	}

	sub vcl_recv {
		return (pass);
	}

	sub vcl_backend_fetch {
		set bereq.backend = fb.backend();
	}
