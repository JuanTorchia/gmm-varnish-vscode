vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		cookie.clean();
		cookie.set("cookie1", "cookie1BAD");
		set resp.http.X-foo = cookie.get_string();
		cookie.clean();
		set resp.http.X-bar = cookie.get_string();
	}
