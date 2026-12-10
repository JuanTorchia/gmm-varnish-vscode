vcl 4.1;

import vtc;
	import std;

	sub dice {
		set resp.http.rnd1 = std.random(0, 1);
		set resp.http.rnd2 = std.random(0, 10);
		set resp.http.rnd3 = std.random(8, 10);
		set resp.http.rnd4 = std.random(99, 100);
	}

	sub vcl_deliver {
		set resp.http.t0 = std.integer(time=std.now());
		vtc.sleep(1s);
		set resp.http.rolling-us = std.timed_call(dice) * 1000 * 1000;
		set resp.http.t1 = std.integer(time=std.now());
	}
