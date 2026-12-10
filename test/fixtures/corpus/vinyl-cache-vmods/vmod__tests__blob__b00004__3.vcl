vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	  set req.http.foo = "AAA=";
	  if (req.url == "/base64") {
		set resp.http.bad64 = blob.encode(IDENTITY,
		    blob=blob.decode(BASE64, encoded="-_-_" + req.http.foo));
	  }
	  elsif (req.url == "/base64url") {
		set resp.http.badurl = blob.encode(IDENTITY,
		    blob=blob.decode(BASE64URL, encoded="+/+/" + req.http.foo));
	  }
	  elsif (req.url == "/base64urlnopad") {
		set resp.http.badpad = blob.encode(IDENTITY,
		    blob=blob.decode(BASE64URLNOPAD,
				     encoded="TWFu" + req.http.foo));
	  }
	  else {
		set resp.status = 404;
	  }
	}
