vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		cookie.set("biscuit", "standard");
		cookie.set("bredela", "eggwhites");
		cookie.set("chocolatechip", "verychippy");
		cookie.set("empire", "jellytots");
		cookie.filter("bredela,empire,baz");
		set resp.http.X-foo = cookie.get_string();

		# Test exotic admin-supplied filter strings.
		cookie.parse("bredela=eggwhites; empire=jellytots");
		cookie.filter(",,,,bredela,    ,baz,");
		set resp.http.X-bar = cookie.get_string();

		cookie.parse("foo=bar; bar=baz");
		cookie.filter(req.http.none);
		set resp.http.X-baz = cookie.get_string();
	}
