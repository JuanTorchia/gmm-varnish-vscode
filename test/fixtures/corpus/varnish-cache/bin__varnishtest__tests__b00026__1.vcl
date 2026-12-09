vcl 4.1;

backend b1 {
		.host = "${s1_addr}";
		.port = "${s1_port}";
		.first_byte_timeout = 2s;
	}
	backend b2 {
		.host = "${s2_addr}";
		.port = "${s2_port}";
		.first_byte_timeout = 1s;
	}

	sub vcl_recv {
		if (req.url  == "from_backend") {
			return(pass);
		}
	}
	sub vcl_backend_fetch {
		set bereq.first_byte_timeout = 2s;
		if (bereq.url  == "from_backend") {
			set bereq.backend = b1;
		} else {
			set bereq.backend = b2;
		}
	}
