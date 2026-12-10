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

	    vd.debug(1);

	    new p = directors.shard_param();
	    p.set(by=KEY, key=1);
	    vd.associate(p.use());

	    new p3 = directors.shard_param();
	    p3.set(by=KEY, key=4294967295);
	}

	sub vcl_recv {
	    if (req.http.pipe) {
		return (pipe);
	    }
	    return(pass);
	}

	sub shard_be {
	    set bereq.backend=vd.backend(resolve=LAZY);

	    if (bereq.url == "/1") {
		# default
	    } else
	    if (bereq.url == "/2") {
		# backend override parameter set
		p.set(by=KEY, key=2147483647);
	    } else
	    if (bereq.url == "/3") {
		# backend override association
		vd.backend(resolve=LAZY, param=p3.use());
	    }
	}

	sub vcl_backend_fetch {
	    call shard_be;
	}

	sub vcl_pipe {
	    call shard_be;
	}

	sub vcl_backend_response {
	    set beresp.http.backend = bereq.backend;
	}
