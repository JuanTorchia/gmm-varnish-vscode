vcl 4.1;

sub vcl_backend_response {
		set beresp.do_esi = beresp.http.surrogate-control ~ "ESI/1.0";
		unset beresp.http.surrogate-control;
	}
	sub vcl_deliver {
		set resp.esi_include_onerror = true;
	}
