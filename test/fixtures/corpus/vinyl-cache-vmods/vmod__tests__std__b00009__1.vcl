vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.x-foo = std.integer(req.http.foo, 0);
		set resp.http.x-bar = std.integer(time=std.time(
		    real=std.real(resp.http.x-foo, 0.0), fallback=now),
		    fallback=1);

		set resp.http.x-baz = std.real(time=std.time(
		    real=std.real(resp.http.x-foo, 0.0), fallback=now),
		    fallback=1.0);

		set resp.http.x-qux = std.integer(
		    real=std.real(req.http.foo, 2.0), fallback=2);

		set resp.http.x-xyzzy1 = std.integer(
		    s=std.real(req.http.foo, 2.0));

		set resp.http.x-xyzzy2 = std.integer(
		    real=std.real(req.http.foo, 2.0));

		set resp.http.x-int-fallback = std.integer(
		    real=123456789012.345 * 1000.0 * 10,
		    fallback=2);
	}
