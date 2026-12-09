vcl 4.1;

sub vcl_recv {
		set req.http.req-keep-alive = !(!req.http.Keep-Alive);
	}

	sub vcl_backend_fetch {
		set bereq.http.bereq-keep-alive = !(!bereq.http.Keep-Alive);
	}

	sub vcl_backend_response {
		set beresp.http.beresp-keep-alive = !(!beresp.http.Keep-Alive);
	}

	sub vcl_deliver {
		set resp.http.resp-keep-alive = !(!resp.http.Keep-Alive);
	}
