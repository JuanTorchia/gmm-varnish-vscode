vcl 4.1;

import std;

	sub log {
		std.log("VCL" + " initiated " + "log");
		std.log("01030507090b0d0f" +
			"11131517191b1d1f" +
			"21232527292b2d2f" +
			"31333537393b3d3f" +
			"41434547494b4d4f" +
			"51535557595b5d5f" +
			"61636567696b6d6f" +
			"71737577797b7d7f" +
			"81838587898b8d8f" +
			"91939597999b9d9f" +
			"a1a3a5a7a9abadaf" +
			"b1b3b5b7b9bbbdbf" +
			"c1c3c5c7c9cbcdcf" +
			"d1d3d5d7d9dbdddf" +
			"e1e3e5e7e9ebedef" +
			"f1f3f5f7f9fbfdff");
	}

	sub vcl_init {
		call log;
	}

	sub vcl_deliver {
		set resp.http.foo = std.toupper(resp.http.foo);
		set resp.http.bar = std.tolower(resp.http.bar);
		std.syslog(8 + 7, "Somebody runs vinyltest");
		call log;
	}
