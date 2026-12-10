vcl 4.1;

backend proforma none;

	import blob;
	import vtc;

	sub vcl_recv {
		return (synth(200));
	}

	sub vcl_synth {
		set req.http.foo = "AAA=";
		if (req.url == "/1") {
			set resp.http.bad
			    = blob.transcode(HEX, IDENTITY, encoded="0x123456");
		}
		elsif (req.url == "/2") {
			set resp.http.bad
			    = blob.transcode(BASE64, IDENTITY,
					     encoded="-_-_" + req.http.foo);
		}
		elsif (req.url == "/3") {
			set resp.http.bad
			    = blob.transcode(BASE64URL, IDENTITY,
					     encoded="+/+/" + req.http.foo);
		}
		elsif (req.url == "/4") {
			set resp.http.bad
			    = blob.transcode(BASE64URLNOPAD, IDENTITY,
					     encoded="TWFu" + req.http.foo);
		}
		elsif (req.url == "/5") {
			set resp.http.bad
			    = blob.transcode(BASE64, BASE64,
					     encoded="_-_-" + req.http.foo);
		}
		elsif (req.url == "/6") {
			set resp.http.bad
			    = blob.transcode(BASE64URL, BASE64URL,
					     encoded="/+/+" + req.http.foo);
		}
		elsif (req.url == "/7") {
			set resp.http.bad
			    = blob.transcode(BASE64URLNOPAD, BASE64URLNOPAD,
					     encoded="Zm9v" + req.http.foo);
		}
		elsif (req.url == "/8") {
			set resp.http.bad
			    = blob.transcode(URL, IDENTITY, encoded="%");
		}
		elsif (req.url == "/9") {
			set resp.http.bad
			    = blob.transcode(URL, IDENTITY, encoded="%2");
		}
		elsif (req.url == "/10") {
			set resp.http.bad
			    = blob.transcode(URL, IDENTITY, encoded="%q");
		}
		elsif (req.url == "/11") {
			set resp.http.bad
			    = blob.transcode(URL, IDENTITY, encoded="%2q");
		}
		elsif (req.url == "/12-ws-id") {
			vtc.workspace_alloc(client, -4);
			set resp.http.bad
			    = blob.transcode(IDENTITY, IDENTITY, encoded="abcdef");
		}
		elsif (req.url == "/13-ws-decode") {
			vtc.workspace_alloc(client, -8);
			set resp.http.bad
			    = blob.transcode(IDENTITY, BASE64, encoded="abcdefghi");
		}
		elsif (req.url == "/14-ws-nul") {
			vtc.workspace_alloc(client, -8);
			set resp.http.bad
			    = blob.transcode(IDENTITY, BASE64, encoded="abcdef");
		}
		elsif (req.url == "/15-stack") {
			# original test case LLM generated, received via
			# gquintard, this is a human rewrite
			# OK to fail, but no panic
			set req.http.big = "${string,repeat,8000,A}";
			set resp.http.bad = blob.transcode(IDENTITY, HEX, encoded =
			    req.http.big + req.http.big + req.http.big + req.http.big +
			    req.http.big + req.http.big + req.http.big + req.http.big +
			    req.http.big + req.http.big + req.http.big + req.http.big +
			    req.http.big + req.http.big + req.http.big + req.http.big +
			    req.http.big + req.http.big + req.http.big + req.http.big +
			    req.http.big + req.http.big + req.http.big + req.http.big);
		}
		else {
			set resp.status = 404;
		}
	}
