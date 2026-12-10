vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.sub1 = std.strstr(req.http.one, "b");
		set resp.http.sub2 = std.strstr(req.http.two, "b");
		set resp.http.sub3 = std.strstr(req.http.unset, "b");
	}
