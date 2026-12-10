vcl 4.1;

import std;
	import debug;

	backend dummy None;

	# call: 1 ref: 5 + 1
	sub foo {
		set resp.http.it = "works";
	}
	# call: 1 ref: 1 + 1 (from bar walk)
	sub barbar {
		# called from bar only, must be marked dynamic
		call barbarbar;
	}
	# call: 2 (1 from bar walk, 1 from barbar walk)
	# ref: 2 + 1
	sub barbarbar {
		# 2nd level call from dynamic
	}
	# call: 0 ref: 1
	sub bar {
		set beresp.http.it = "works";
		call barbar;
	}
	# call: 0 ref: 1
	sub indirect {
		debug.call(foo);
	}
	# call: 0 ref: 1
	sub direct {
		call foo;
	}
	# call: 0 ref: 2
	sub recursive {
		std.log("recursive called");
		debug.call(recursive);
	}
	# call: 1 ref: 1
	sub recursive_indirect {
		std.log("recursive_indirect called");
		debug.call(recursive_indirect);
	}
	# call: 1 ref: 1
	sub rollback {
		std.rollback(req);
	}
	# call: 0 ref: 1
	sub priv_top {
		debug.test_priv_top("only works on client side");
	}

	sub vcl_recv {
		if (req.url == "/wrong") {
			debug.call(foo);
		}
		if (req.url == "/recursive") {
			debug.call(recursive);
		}
		if (req.url == "/recursive_indirect") {
			call recursive_indirect;
		}
		if (req.url == "/priv_top") {
			return (pass);
		}
		return (synth(200));
	}
	sub vcl_synth {
		if (req.url == "/foo") {
			debug.call(foo);
		} else if (req.url == "/direct") {
			debug.call(direct);
		} else if (req.url == "/indirect") {
			debug.call(indirect);
		} else if (req.url == "/rollback") {
			debug.call(rollback);
		} else if (req.url == "/callthenrollback") {
			debug.call(foo);
			call rollback;
			if (! resp.http.it) {
				set resp.http.rolledback = true;
			}
			debug.call(foo);
		} else if (req.url == "/checkwrong") {
			set resp.body = debug.check_call(bar);
			set resp.status = 500;
		}
		return (deliver);
	}
	sub vcl_backend_fetch {
		debug.call(priv_top);
	}
	sub vcl_backend_response {
		set beresp.status = 200;
	}
	sub vcl_backend_error {
		# falling through to None backend would be success
		call vcl_backend_response;
		debug.call(vcl_backend_response);
		return (deliver);
	}
