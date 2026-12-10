vcl 4.1;

import blob;

	backend proforma none;

	sub vcl_recv {
		return (synth(200));
	}

	sub vcl_synth {
		set req.http.foo = "AAA=";
		if (req.url == "/1") {
			set resp.http.good
			    = blob.transcode(URL, IDENTITY, length=3,
					     encoded="%2c%q");
		}
		elsif (req.url == "/2") {
			set resp.http.good
			    = blob.transcode(URL, IDENTITY, length=3,
					     encoded="%3a%2q");
		}
		elsif (req.url == "/3") {
			set resp.http.bad
			    = blob.transcode(HEX, IDENTITY, length=8,
					     encoded="0x123456");
		}
		elsif (req.url == "/4") {
			set resp.http.bad
			    = blob.transcode(BASE64, IDENTITY, length=4,
					     encoded="-_-_" + req.http.foo);
		}
		elsif (req.url == "/5") {
			set resp.http.bad
			    = blob.transcode(BASE64URL, IDENTITY, length=4,
					     encoded="+/+/" + req.http.foo);
		}
		elsif (req.url == "/6") {
			set resp.http.bad
			    = blob.transcode(BASE64URLNOPAD, IDENTITY, length=8,
					     encoded="TWFu" + req.http.foo);
		}
		elsif (req.url == "/7") {
			set resp.http.bad
			    = blob.transcode(BASE64, BASE64, length=4,
					     encoded="_-_-" + req.http.foo);
		}
		elsif (req.url == "/8") {
			set resp.http.bad
			    = blob.transcode(BASE64URL, BASE64URL, length=4,
					     encoded="/+/+" + req.http.foo);
		}
		elsif (req.url == "/9") {
			set resp.http.bad
			    = blob.transcode(BASE64URLNOPAD,
					     BASE64URLNOPAD, length=8,
					     encoded="Zm9v" + req.http.foo);
		}
		elsif (req.url == "/10") {
			set resp.http.bad
			    = blob.transcode(URL, IDENTITY, length=1,
					     encoded="%20");
		}
		elsif (req.url == "/11") {
			set resp.http.bad
			    = blob.transcode(URL, IDENTITY, length=2,
					     encoded="%20");
		}
		else {
			set resp.status = 404;
		}
	}
