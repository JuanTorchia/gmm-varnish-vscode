vcl 4.1;

import std;
	import directors;

	sub vcl_init {
		new vd = directors.shard();
		if (!vd.add_backend(s1)) {
			return(fail("add s1 failed"));
		}
		if (!vd.add_backend(s2)) {
			return(fail("add s2 failed"));
		}
		if (!vd.add_backend(s3)) {
			return(fail("add s3 failed"));
		}
		if (!vd.reconfigure(replicas=25)) {
			return(fail("reconfigure failed"));
		}
	}

	sub vcl_recv {
		set req.backend_hint = vd.backend(by=KEY, key=std.integer(req.http.key));
		return(pass);
	}

	sub vcl_backend_response {
		set beresp.http.backend = beresp.backend;
	}
