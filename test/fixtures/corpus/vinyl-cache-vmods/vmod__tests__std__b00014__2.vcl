vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.Match
			= std.fnmatch(req.http.Pattern, req.http.Subject);
	}
