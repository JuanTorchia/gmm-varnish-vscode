vcl 4.1;

import directors;

	sub vcl_init {
		new vd = directors.fallback(sticky = true);
		vd.add_backend(s1);
		vd.add_backend(s2);
		vd.add_backend(s3);
		vd.add_backend(s4);
	}

	sub vcl_recv {
		set req.backend_hint = vd.backend();
		return(pass);
	}

	sub vcl_deliver {
		if (req.url == "/bar") {
			vd.remove_backend(s2);
		} else if (req.url == "/baz") {
			vd.remove_backend(s4);
		} else if (req.url == "/qux") {
			vd.remove_backend(s3);
		}
	}
