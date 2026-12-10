vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		cookie.parse(req.http.cookie);
		set resp.http.cookiestring = cookie.get_string();
		set resp.http.cookie1 = cookie.isset("cookie1");
	}
