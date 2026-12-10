vcl 4.1;

import std;
	backend b None;

	sub vcl_recv {
		return (synth(200));
	}

	sub vcl_synth {
		set resp.http.Match
			= std.fnmatch(req.http.Pattern, req.http.Subject);
		set resp.http.Match-Nopathname = std.fnmatch(req.http.Pattern,
							     req.http.Subject,
							     pathname=false);
		set resp.http.Match-Noescape = std.fnmatch(req.http.Pattern,
							   req.http.Subject,
							   noescape=true);
		set resp.http.Match-Period = std.fnmatch(req.http.Pattern,
							 req.http.Subject,
							 period=true);
	}
