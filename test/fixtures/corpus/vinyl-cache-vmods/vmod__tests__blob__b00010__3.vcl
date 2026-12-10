vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_init {
		new up07 = blob.blob(BASE64, "AAECAwQFBgc=");
		new empty = blob.blob(IDENTITY, "");
	}

	sub vcl_recv {
		return (synth(200));
	}

	sub vcl_synth {
		if (req.url == "/empty") {
			set resp.http.empty = blob.encode(BASE64, blob=
			    blob.sub(empty.get(), 1B));
		}
		elsif (req.url == "/toolong") {
			set resp.http.toolong
			    = blob.encode(BASE64,
					  blob=blob.sub(up07.get(), 9B));
		}
		elsif (req.url == "/badoffset") {
			set resp.http.badoffset = blob.encode(BASE64,
			    blob=blob.sub(up07.get(), 4B, 5B));
		}
		else {
			set resp.status = 404;
		}
	}
