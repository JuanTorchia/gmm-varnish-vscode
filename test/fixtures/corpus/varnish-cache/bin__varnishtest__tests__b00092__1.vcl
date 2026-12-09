vcl 4.1;

import debug;

	sub vcl_recv {
		return (pass);
	}
	sub vcl_deliver {
		if (req.restarts == 0) {
			set req.method = resp.http.method;
			debug.log_strands("resp.http.method", resp.http.method);
		} else if (req.restarts == 1) {
			set req.url = resp.http.url;
			debug.log_strands("resp.http.url", resp.http.url);
		} else {
			set resp.http.method = req.method;
			set resp.http.url = req.url;
			debug.log_strands("req.method", req.method);
			debug.log_strands("req.url", req.url);
			return (deliver);
		}
		return (restart);
	}
