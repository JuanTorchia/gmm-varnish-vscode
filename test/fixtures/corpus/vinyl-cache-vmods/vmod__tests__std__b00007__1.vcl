vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.url = std.querysort(req.http.url);
	}
