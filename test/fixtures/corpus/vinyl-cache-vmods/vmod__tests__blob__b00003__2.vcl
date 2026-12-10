vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_recv {
	  return(synth(200));
	}
	sub vcl_synth {
	  set req.http.foo = "123";
	  set resp.http.badhex = blob.encode(HEX, UPPER,
				 blob.decode(HEX, 2,
					     encoded="g" + req.http.foo));
	}
