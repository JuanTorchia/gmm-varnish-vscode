vcl 4.1;

import std;
	import debug;

	sub vcl_deliver {
		std.timestamp("t0");

		debug.store_ip(std.ip("8.8.8.*", client.ip));
		set resp.http.ip0 = debug.get_ip();
		set resp.http.port0 = std.port(debug.get_ip());
		std.timestamp("8.8.8.*, client.ip");

		debug.store_ip(std.ip("9.9.9.*", server.ip));
		set resp.http.ip1 = debug.get_ip();
		set resp.http.port1 = std.port(debug.get_ip());
		std.timestamp("9.9.9.*, server.ip");

		debug.store_ip(std.ip("1.2.3.*", "127.0.0.2"));
		set resp.http.ip2 = debug.get_ip();
		set resp.http.port2 = std.port(debug.get_ip());
		std.timestamp("1.2.3.*");

		debug.store_ip(std.ip("1.2.3.5", "127.0.0.3"));
		set resp.http.ip3 = debug.get_ip();
		set resp.http.port3 = std.port(debug.get_ip());
		std.timestamp("1.2.3.5");

		debug.store_ip(std.ip("2001:db8::", "[::1]"));
		set resp.http.ip4 = debug.get_ip();
		set resp.http.port4 = std.port(debug.get_ip());
		std.timestamp("2001:db8::");

		debug.store_ip(std.ip("2001::db8::", "[::1]", resolve = false));
		set resp.http.ip5 = debug.get_ip();
		set resp.http.port5 = std.port(debug.get_ip());
		std.timestamp("2001::db8::");

		debug.store_ip(std.ip("localhost", "0.0.0.0", resolve = false));
		set resp.http.ip6 = debug.get_ip();
		set resp.http.port6 = std.port(debug.get_ip());
		std.timestamp("localhost, resolve = false");

		debug.store_ip(std.ip("1.2.3.4", "0.0.0.0", resolve = false));
		set resp.http.ip7 = debug.get_ip();
		set resp.http.port7 = std.port(debug.get_ip());
		std.timestamp("1.2.3.4, resolve = false");

		debug.store_ip(std.ip("1.2.3.4 8080", "0.0.0.0"));
		set resp.http.ip8 = debug.get_ip();
		set resp.http.port8 = std.port(debug.get_ip());
		std.timestamp("1.2.3.4 8080");

		debug.store_ip(std.ip("1.2.3.4:443", "0.0.0.0"));
		set resp.http.ip9 = debug.get_ip();
		set resp.http.port9 = std.port(debug.get_ip());
		std.timestamp("1.2.3.4:443");

		debug.store_ip(std.ip("1.2.3.4", "0.0.0.0", resolve = false));
		set resp.http.ip10 = debug.get_ip();
		set resp.http.port10 = std.port(debug.get_ip());
		std.timestamp("1.2.3.4, resolve = false");

		debug.store_ip(std.ip("9.9.9.*", "${s1_sock}"));
		set resp.http.ip10 = debug.get_ip();
		set resp.http.port10 = std.port(debug.get_ip());
		std.timestamp("9.9.9.*, ${s1_sock}");

		debug.store_ip(std.ip("1.2.3.4 80", "0.0.0.0", p = "443"));
		set resp.http.ip11 = debug.get_ip();
		set resp.http.port11 = std.port(debug.get_ip());
		std.timestamp("1.2.3.4 80, p = 443");

		debug.store_ip(std.ip(req.http.nonexistent, server.ip));
		set resp.http.ip12 = debug.get_ip();
		set resp.http.port12 = std.port(debug.get_ip());
		std.timestamp("NULL, server.ip");

	}
