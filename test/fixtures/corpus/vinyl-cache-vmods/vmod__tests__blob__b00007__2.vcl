vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_recv {
		return (synth(200));
	}

	sub vcl_synth {
		if (req.url == "/percent") {
			set resp.http.bad = blob.encode(URL, UPPER,
					    blob.decode(URL, 1, "%20"));
		}
		elsif (req.url == "/percent-two") {
			set resp.http.bad = blob.encode(URL, UPPER,
					    blob.decode(URL, 2, "%20"));
		}
		elsif (req.url == "/comma") {
			set resp.http.good = blob.encode(IDENTITY, blob=
					     blob.decode(URL, 3, "%2c%q"));
		}
		elsif (req.url == "/colon") {
			set resp.http.good = blob.encode(IDENTITY, blob=
					     blob.decode(URL, 3, "%3a%2q"));
		}
		else {
			set resp.status = 404;
		}
	}
