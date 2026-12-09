vcl 4.1;

sub vcl_recv {
		return (pass);
	}

	sub vcl_backend_fetch {
		set bereq.retry_connect = false;
	}
