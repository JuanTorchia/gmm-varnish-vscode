vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_recv {
	  return (synth(200));
	}
	sub vcl_synth {
	  if (req.url == "/b64lc") {
	    set resp.http.b64lc =
	      blob.encode(BASE64, LOWER, blob.decode(IDENTITY, encoded=""));
	  }
	  elsif (req.url == "/b64uc") {
	    set resp.http.b64uc =
	      blob.encode(BASE64, UPPER, blob.decode(IDENTITY, encoded=""));
	  }
	  elsif (req.url == "/b64urllc") {
	    set resp.http.b64urllc =
	      blob.encode(BASE64URL, LOWER, blob.decode(IDENTITY, encoded=""));
	  }
	  elsif (req.url == "/b64urluc") {
	    set resp.http.b64urluc =
	      blob.encode(BASE64URL, UPPER, blob.decode(IDENTITY, encoded=""));
	  }
	  elsif (req.url == "/b64urlnopadlc") {
	    set resp.http.b64urlnopadlc =
	      blob.encode(BASE64URLNOPAD, LOWER, blob.decode(IDENTITY,
							     encoded=""));
	  }
	  elsif (req.url == "/b64urlnopaduc") {
	    set resp.http.b64urlnopaduc =
	      blob.encode(BASE64URLNOPAD, UPPER, blob.decode(IDENTITY,
							     encoded=""));
	  }
	  else {
		set resp.status = 404;
	  }
	}
