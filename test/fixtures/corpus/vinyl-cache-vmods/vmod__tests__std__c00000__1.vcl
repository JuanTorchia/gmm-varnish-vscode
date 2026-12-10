vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.foo = std.toupper(resp.http.foo);
		set resp.http.bar = std.tolower(resp.http.bar);
		set resp.http.vcl40 = std.syntax(4.0);
		set resp.http.vcl41 = std.syntax(4.1);
		set resp.http.vcl42 = std.syntax(4.2);
		std.set_ip_tos(32);
	}
