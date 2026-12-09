vcl 4.1;

sub vcl_recv {
		if (req.url ~ "^/blah$") {
			set req.backend_hint = s1;
		} else {
			set req.backend_hint = s2;
		}
	}
