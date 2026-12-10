vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.vcl40 = std.syntax(4.0);
		set resp.http.vcl41 = std.syntax(4.1);
		set resp.http.vcl42 = std.syntax(4.2);
	}
