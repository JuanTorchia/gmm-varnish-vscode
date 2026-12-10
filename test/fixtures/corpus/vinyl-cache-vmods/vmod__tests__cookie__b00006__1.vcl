vcl 4.1;

import cookie;

	sub vcl_recv {
		cookie.parse(req.http.cookie);

		if (req.url == "/s1") {
			set req.backend_hint = s1;
		}
		else {
			set req.backend_hint = s2;
		}
	}

	sub vcl_deliver {
		set resp.http.x-val = cookie.get("a");
	}
