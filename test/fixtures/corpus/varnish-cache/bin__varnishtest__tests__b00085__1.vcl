vcl 4.1;

backend default none;

	import debug;

	sub vcl_recv {
		return (synth(200, debug.resolve_range(req.http.resolve,
		    req.http.def-port, req.http.fail-port)));
	}
