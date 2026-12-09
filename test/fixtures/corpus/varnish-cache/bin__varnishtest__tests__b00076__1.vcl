vcl 4.1;

import std;
	backend be none;
	sub vcl_recv {
		std.collect(req.http."...");
		return (synth(200));
	}
	sub vcl_synth {
		set resp.http."123" = "456";
		set resp.http."456" = resp.http."123";
		set resp.http.{"!!!"} = "???";
		set resp.http."""resp.http.foo""" = "bar";
		set resp.http.bar = resp.http."resp.http.foo".upper();
		set resp.http."..." = req.http."...";
	}
