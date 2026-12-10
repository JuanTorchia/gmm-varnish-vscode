vcl 4.1;

import blob;
	backend proforma none;

	sub vcl_recv {
		return(synth(200));
	}
	sub vcl_synth {
	  if (req.url == "/lc") {
	    set resp.http.lc =
	      blob.encode(IDENTITY, LOWER, blob.decode(IDENTITY,
						       encoded="foobar"));
	  }
	  elsif (req.url == "/uc") {
	    set resp.http.uc =
	      blob.encode(IDENTITY, UPPER, blob.decode(IDENTITY,
						       encoded="foobar"));
	  }
	  else {
	    set resp.status = 404;
	  }
	}
