vcl 4.1;

sub vcl_recv {
		return (pass);
	}
	sub vcl_backend_fetch {
		set bereq.first_byte_timeout = 0.5s;
	}
