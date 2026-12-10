vcl 4.1;

import std;
	import directors;
	import blob;

	sub vcl_init {
		new vd = directors.shard();
		vd.debug(3);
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
		set req.backend_hint = vd.backend(by=BLOB,
		    key_blob=blob.decode(HEX, encoded=
			regsub(req.url, "^/", "")));
		return(pass);
	}
