vcl 4.1;

sub vcl_backend_fetch {
		set bereq.between_bytes_timeout = 2s;
	}
	sub vcl_backend_response {
		set beresp.do_stream = false;
	}
