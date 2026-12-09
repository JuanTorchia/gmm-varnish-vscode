vcl 4.1;

backend s1 {
		.host = "127.0.0.1";
		.port = "2222";
		.probe = { .url = "/"; }
	}
	backend s2 {
		.host = "::1:2:3:4";
		.port = "3333";
	}

	sub vcl_recv {
		set req.backend_hint = s0;
		set req.backend_hint = s1;
		set req.backend_hint = s2;
	}
