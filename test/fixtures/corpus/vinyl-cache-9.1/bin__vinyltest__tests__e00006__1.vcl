vcl 4.1;

sub vcl_recv {
		set req.backend_hint = s2;
		set req.backend_hint = s1;
		return (pass);
	}
	sub vcl_backend_response {
		set beresp.do_esi = true;
		set beresp.esi_ignore_https = true;
	}
