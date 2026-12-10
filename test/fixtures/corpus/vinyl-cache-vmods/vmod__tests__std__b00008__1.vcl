vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.t0 = std.real(req.http.foo, 0.0);
		set resp.http.t1 = std.real(req.http.bar, 0.0);
		set resp.http.t2 = std.real(req.http.nonexistent, 0.0);
		set resp.http.t3 = std.real("1.", 0.0);
		set resp.http.t4 = std.real("1.0", 0.0);
		set resp.http.t5 = std.real("1.0 ", 0.0);
		set resp.http.t6 = std.real(" 1.0", 0.0);
		set resp.http.t7 = std.real(" 1.0 ", 0.0);
		set resp.http.t8 = std.round(42.42);
		set resp.http.t9 = std.round(-42.42);
	}
