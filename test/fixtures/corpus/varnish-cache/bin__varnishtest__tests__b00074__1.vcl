vcl 4.1;

import std;

	backend proforma None;

	sub vcl_init {
		std.log("i0");
		std.log("i1");
		std.log("i2");
		std.log("i3");
	}

	sub vcl_recv {
		std.log("r0");
		std.log("r1");
		std.log("r2");
		std.log("r3");
	}
