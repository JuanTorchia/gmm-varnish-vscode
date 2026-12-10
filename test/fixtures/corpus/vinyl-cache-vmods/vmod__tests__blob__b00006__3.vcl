vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_recv {
		return (synth(200));
	}

	sub vcl_synth {
		if (req.url == "/percent") {
			set resp.http.bad
			    = blob.encode(URL, UPPER, blob.decode(URL,
								  encoded="%"));
		}
		elsif (req.url == "/percent-two") {
			set resp.http.bad = blob.encode(URL, UPPER,
					    blob.decode(URL, encoded="%2"));
		}
		elsif (req.url == "/percent-q") {
			set resp.http.bad = blob.encode(URL, UPPER,
					    blob.decode(URL, encoded="%q"));
		}
		elsif (req.url == "/percent-two-q") {
			set resp.http.bad = blob.encode(URL, UPPER,
					    blob.decode(URL, encoded="%2q"));
		}
		elsif (req.url == "/percent-split") {
			set resp.http.good = blob.encode(URL, UPPER,
					     blob.decode(URL, encoded="%4" + "1"));
		}
		else {
			set resp.status = 404;
		}
	}
