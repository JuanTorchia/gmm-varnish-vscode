vcl 4.1;

backend default {
		# Non-routeable IPv4 address to simulate connect_timeout
		# XXX: $\{blackhole_backend}
		.host = "10.255.255.1 80";
		.max_connections = 1;
		.wait_limit = 1;
		.wait_timeout = 0.2s;
	}
