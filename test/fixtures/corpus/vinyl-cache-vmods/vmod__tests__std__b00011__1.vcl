vcl 4.1;

import std;
	import vtc;

	sub vcl_deliver {
		set resp.http.x-date = std.time(
		    regsub(req.http.x-date, "z", " "), now);
		if (req.http.over) {
			vtc.workspace_alloc(client, -1);
		}
		set resp.http.utc = std.strftime(
		    std.time(req.http.x-date, now),
		    "%Y%m%dT%H%M%SZ");
		if (std.time(req.http.x-date, now) < now - 1y) {
			set resp.http.x-past = 1;
		}
		if (std.time(req.http.x-date, now) > now + 1y) {
			set resp.http.x-future = 1;
		}
		if (req.http.real) {
			if (resp.http.x-date != "" +
			    std.time(real=std.real(req.http.real))) {
				return(synth(503));
			}
		}
		if (req.http.integer) {
			if (resp.http.x-date != "" +
			    std.time(integer=std.integer(req.http.integer))) {
				return(synth(503));
			}
		}
	}
