vcl 4.1;

import std;

	sub vcl_init {
		# Make sure that this doesn't cause ill effects
		std.timestamp("bogus");
	}

	sub vcl_recv {
		std.timestamp("vcl_recv");
	}

	sub vcl_backend_fetch {
		std.timestamp("vcl_backend_fetch");
	}
