vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		cookie.set("biscuit", "standard");
		cookie.set("bredela", "eggwhites");
		cookie.set("empire", "jellytots");

		set resp.http.X-foo = cookie.get_string();
		cookie.filter_re("^NOT-MATCHING-ANYTHING$");
		set resp.http.X-bar = cookie.get_string();

		cookie.filter_re("^bredela");
		set resp.http.X-baz = cookie.get_string();

		cookie.filter_re(".*");
		set resp.http.X-qux = cookie.get_string();
	}
