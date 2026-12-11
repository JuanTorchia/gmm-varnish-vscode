vcl 4.1;

sub vcl_backend_response {
		set beresp.storage = storage.test;
		set beresp.do_stream = false;
	}
