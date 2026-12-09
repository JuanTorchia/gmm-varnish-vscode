vcl 4.1;

sub vcl_backend_fetch {
		set bereq.http.bgfetch = bereq.is_bgfetch;
	}
