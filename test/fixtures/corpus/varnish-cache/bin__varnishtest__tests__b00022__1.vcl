vcl 4.1;

backend b1 {
		.host = "${s1_addr}";
		.port = "${s1_port}";
		.between_bytes_timeout = 1s;
	}
	sub vcl_backend_response {
		set beresp.do_stream = false;
	}
