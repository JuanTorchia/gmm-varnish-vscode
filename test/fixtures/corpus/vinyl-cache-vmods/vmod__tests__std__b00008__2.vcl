vcl 4.1;

import std;

	sub vcl_deliver {
		set resp.http.converted = std.real(req.http.foo, 0);

		if (req.http.nofb) {
			set resp.http.nofb = std.real(req.http.foo);
		}

		if (req.http.bool) {
			set resp.http.bool =
			    std.real(bool=req.http.bool != "");
		}
		if (req.http.bytes) {
			set resp.http.bytes =
			    std.real(bytes=std.bytes(req.http.bytes));
		}
		if (req.http.duration) {
			set resp.http.duration =
			    std.real(duration=std.duration(req.http.duration));
		}
		if (req.http.integer) {
			set resp.http.integer =
			    std.real(integer=std.integer(req.http.integer));
		}
		if (req.http.time) {
			set resp.http.time =
			    std.real(time=std.time(req.http.time));
		}
	}
