vcl 4.1;

import debug;
	import std;
	backend dummy None;
	sub vcl_recv {
		return (synth(200));
	}
	sub vcl_synth {
		set resp.http.ci = client.ip;
		set resp.http.s-ci = debug.client_ip();
		set resp.http.pi = std.port(client.ip);
		set resp.http.s-pi = debug.client_port();
	}
