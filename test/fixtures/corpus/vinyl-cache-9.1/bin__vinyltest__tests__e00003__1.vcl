vcl 4.1;

sub vcl_synth {
		set resp.body = """
		""";
		return (deliver);
	}
	sub vcl_recv {
		if (req.esi_level > 0) {
			set req.url = req.url + req.esi_level;
			if (req.url ~ "^/synth") {
				return (synth(3200));
			}
		} else {
			set req.http.esi0 = "foo";
		}
	}
	sub vcl_backend_response {
		if (bereq.url == "/") {
			set beresp.do_esi = true;
		}
	}
	sub vcl_deliver {
		set resp.http.can_esi = obj.can_esi;
		set resp.http."0method" = req0.method;
		set resp.http."0url" = req0.url;
		set resp.http."0proto" = req0.proto;
		set resp.http."0ua" = req0.http.User-Agent;

		# make ReqAcct deterministic
		unset resp.http.via;
	}
