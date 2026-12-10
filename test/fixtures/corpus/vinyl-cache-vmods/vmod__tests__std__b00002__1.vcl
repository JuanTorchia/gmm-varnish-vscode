vcl 4.1;

import std;

	sub vcl_deliver {
		if (req.http.d-real) {
			set resp.http.duration =
			    std.duration(real=std.real(req.http.d-real))
			    + 1000000s;
		} else if (req.http.d-int) {
			set resp.http.duration =
			    std.duration(integer=std.integer(req.http.d-int))
			    + 1000000s;
		} else if (req.http.duration-nf) {
			set resp.http.duration =
			    std.duration(req.http.duration) + 1000000s;
		} else if (req.http.duration-lit) {
			set resp.http.duration =
			    std.duration(req.http.duration-lit, 0.42s);
		} else {
			set resp.http.duration =
			    std.duration(req.http.duration, 1s) + 1000000s;
		}
		if (req.http.b-real) {
			set resp.http.bytes =
			    std.bytes(real=std.real(req.http.b-real))
			    + 512B;
		} else if (req.http.b-int) {
			set resp.http.bytes =
			    std.bytes(integer=std.integer(req.http.b-int))
			    + 512B;
		} else if (req.http.bytes-nf) {
			set resp.http.bytes = std.bytes(req.http.bytes-nf)
			    + 512B;
		} else {
			set resp.http.bytes = std.bytes(req.http.bytes, 10K)
			    + 512B;
		}
	}
