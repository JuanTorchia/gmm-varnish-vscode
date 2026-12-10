vcl 4.1;

import directors;

	sub vcl_init {
		new vd = directors.shard();
		vd.debug(4);
		vd.add_backend(s1);
		vd.add_backend(s2);
		vd.add_backend(s3);
		vd.set_rampup(15s);
		vd.reconfigure(25);
	}

	sub vcl_recv {
		set req.backend_hint = vd.backend(by=KEY,
		    key=1756955383);
		return(pass);
	}
