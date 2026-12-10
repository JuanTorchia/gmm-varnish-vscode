vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		cookie.set("cookie1", "cookie1BAD");
		cookie.set("cookie2", "cookie2value");
		cookie.set("cookie3", "cookie3value");
		cookie.set("cookie4", "cookie4value");
		cookie.set("cookie1", "cookie1value"); # overrides cookie1
		cookie.delete("cookie2");
		set resp.http.X-foo = cookie.get_string();
	}
