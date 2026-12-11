vcl 4.1;

sub vcl_recv {
		return(pass);
	}
	sub vcl_backend_response {
		set beresp.http.x-ttl = beresp.ttl;
	}
	sub vcl_deliver {
		set resp.http.o_uncacheable = obj.uncacheable;
		set resp.http.xport = req.transport;
	}
