vcl 4.1;

sub vcl_recv {
		if (req.url == "/1") {
			set req.backend_hint = s1;
		} else {
			set req.backend_hint = s2;
		}
	}
	sub vcl_backend_response {
		set beresp.do_stream = false;
	}
	sub vcl_deliver {
		# make s_resp_hdrbytes deterministic
		unset resp.http.via;
	}
