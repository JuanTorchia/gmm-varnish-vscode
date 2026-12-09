vcl 4.1;

backend default None;

	sub vcl_recv {
		return(synth(200));
	}

	sub vcl_synth {
		set resp.http.addr = "${v1_addr}";
		set resp.http.port = "${v1_port}";
		set resp.http.sock = "${v1_sock}";
		set resp.http.a0_addr = "${v1_a0_addr}";
		set resp.http.a0_port = "${v1_a0_port}";
		set resp.http.a0_sock = "${v1_a0_sock}";
		set resp.http.a1_addr = "${v1_a1_addr}";
		set resp.http.a1_port = "${v1_a1_port}";
		set resp.http.a1_sock = "${v1_a1_sock}";
	}
