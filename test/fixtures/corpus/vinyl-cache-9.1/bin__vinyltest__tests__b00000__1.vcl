vcl 4.1;

sub vcl_recv {
		if (req.url == "/1") {
			set req.backend_hint = s1;
		} else {
			set req.backend_hint = s2;
		}
		if (req.method != req0.method) {
			return (synth(500, "method"));
		}
		if (req.url != req0.url) {
			return (synth(500, "url"));
		}
		if (req.proto != req0.proto) {
			return (synth(500, "proto"));
		}
		if (req.http.User-Agent != req0.http.User-Agent) {
			return (synth(500, "UA"));
		}
	}
	sub vcl_backend_response {
		set beresp.do_stream = false;
	}
	sub vcl_deliver {
		# make s_resp_hdrbytes deterministic
		unset resp.http.via;
	}
