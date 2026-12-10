vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_init {
	  new b = blob.blob(IDENTITY, "");
	}

	sub vcl_recv {
	  return (synth(200));
	}

	sub vcl_synth {
	  if (req.url == "/idlc") {
	    set resp.http.idlc = b.encode(IDENTITY, LOWER);
	  }
	  elsif (req.url == "/iduc") {
	    set resp.http.iduc = b.encode(IDENTITY, UPPER);
	  }
	  if (req.url == "/b64lc") {
	    set resp.http.b64lc = b.encode(BASE64, LOWER);
	  }
	  elsif (req.url == "/b64uc") {
	    set resp.http.b64uc = b.encode(BASE64, UPPER);
	  }
	  elsif (req.url == "/b64urllc") {
	    set resp.http.b64urllc = b.encode(BASE64URL, LOWER);
	  }
	  elsif (req.url == "/b64urluc") {
	    set resp.http.b64urluc = b.encode(BASE64URL, UPPER);
	  }
	  elsif (req.url == "/b64urlnopadlc") {
	    set resp.http.b64urlnopadlc = b.encode(BASE64URLNOPAD, LOWER);
	  }
	  elsif (req.url == "/b64urlnopaduc") {
	    set resp.http.b64urlnopaduc = b.encode(BASE64URLNOPAD, UPPER);
	  }
	  else {
	    set resp.status = 404;
	  }
	}
