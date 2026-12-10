vcl 4.1;

import debug;
	import std;

	backend b None;

	sub logger {
		std.log("logger called");
	}

	sub vcl_init {
		debug.call(logger);
	}

	sub vcl_fini {
		debug.call(logger);
	}
