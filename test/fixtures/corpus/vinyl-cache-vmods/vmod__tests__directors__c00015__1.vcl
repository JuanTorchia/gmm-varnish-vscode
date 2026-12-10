vcl 4.1;

import directors;
    import blob;

    backend dummy None;

    sub vcl_init {
	new shard = directors.shard();
	new p = directors.shard_param();
	p.set(by=BLOB, key_blob=blob.decode(HEX, encoded=""));
    }

    sub vcl_recv {
	if (req.url == "/1") {
	    set req.backend_hint = shard.backend(
	      param=blob.decode(HEX, encoded=""));
	}
    }
