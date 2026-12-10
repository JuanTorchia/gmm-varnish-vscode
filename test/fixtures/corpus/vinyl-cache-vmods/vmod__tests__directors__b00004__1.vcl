vcl 4.1;

import directors;

	sub vcl_init {
		new vd = directors.fallback(sticky = true);
		vd.add_backend(s1);
		vd.add_backend(s2);
		vd.add_backend(s3);
	}

	sub vcl_recv {
		set req.backend_hint = vd.backend();
		return(pass);
	}
