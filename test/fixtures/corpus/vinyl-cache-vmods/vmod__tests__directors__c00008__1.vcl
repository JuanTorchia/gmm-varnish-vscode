vcl 4.1;

import directors;
	import blob;

	sub vcl_init {
		new vd = directors.shard();
		vd.add_backend(s1);
		vd.add_backend(s2);
		vd.add_backend(s3);
		vd.reconfigure(25);
	}

	sub vcl_backend_fetch {
		set bereq.backend = vd.backend(by=BLOB,
		    key_blob=blob.decode(HEX, encoded=
			regsub(bereq.url, "^/", "")));
		return(fetch);
	}
