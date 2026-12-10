vcl 4.1;

import directors;

	sub vcl_init {
		new vd = directors.shard();
		vd.add_backend(s1);
		vd.add_backend(s2);
		vd.add_backend(s3);
		vd.reconfigure(replicas=25);
	}

	sub vcl_recv {
		set req.backend_hint = vd.backend();
		return(pass);
	}

	sub vcl_backend_response {
		set beresp.http.backend = beresp.backend;
	}
