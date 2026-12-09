vcl 4.1;

import debug;

	sub vcl_recv {
		if (req.url == "/9") {
			set req.http.foo = {"
			"};
		}
	}
	sub vcl_deliver {
		if (req.url == "/9") {
			set resp.http.valid1 = debug.validhdr({"
			"});
			set resp.http.valid2 = debug.validhdr("a");
		}
	}
