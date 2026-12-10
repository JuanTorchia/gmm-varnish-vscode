vcl 4.1;

import blob;

	backend profoma none;

	sub vcl_recv {
	  return (synth(200));
	}

	sub vcl_synth {
	  set req.http.foo = "AAA=";
	  if (req.url == "/base64") {
		set resp.http.bad64 = blob.encode(IDENTITY,
		    blob=blob.decode(BASE64, 8, "-_-_" + req.http.foo));
	  }
	  elsif (req.url == "/base64url") {
		set resp.http.badurl = blob.encode(IDENTITY,
		    blob=blob.decode(BASE64URL, 8, "+/+/" + req.http.foo));
	  }
	  elsif (req.url == "/base64urlnopad") {
		set resp.http.badpad = blob.encode(IDENTITY,
		    blob=blob.decode(BASE64URLNOPAD, 8,
				     "TWFu" + req.http.foo));
	  }
	  else {
		set resp.status = 404;
	  }
	}
