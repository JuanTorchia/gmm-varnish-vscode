vcl 4.1;

sub vcl_recv {
		if (req.http.X-Force-Miss) {
			set req.hash_always_miss = true;
		}
	}
	sub vcl_backend_response {
		if (beresp.status != 200 || bereq.http.X-Force-Miss) {
			set beresp.ttl = 0s;
		} else {
			set beresp.ttl = 0.001s;
		}
		set beresp.grace = 10s;
		return (deliver);
	}
