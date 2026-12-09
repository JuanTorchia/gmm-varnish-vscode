vcl 4.1;

sub vcl_recv {
		if (req.url == "/2") {
			return (pass);
		}
	}
	sub vcl_backend_response {
		set beresp.do_stream = false;
	}
