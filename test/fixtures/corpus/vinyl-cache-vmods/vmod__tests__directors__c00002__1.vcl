vcl 4.1;

import directors;
	sub vcl_init {
		new rr1 = directors.round_robin();
		rr1.add_backend(s1);
		rr1.add_backend(s3);

		new rr2 = directors.round_robin();
		rr2.add_backend(s2);
		rr2.add_backend(s4);

		new rr3 = directors.round_robin();
		rr3.add_backend(rr1.backend());
		rr3.add_backend(rr2.backend());
	}

	sub vcl_backend_fetch {
		set bereq.backend = rr3.backend();
	}
