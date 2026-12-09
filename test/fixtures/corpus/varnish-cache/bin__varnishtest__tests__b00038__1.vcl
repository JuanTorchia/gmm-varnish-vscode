vcl 4.1;

sub vcl_backend_fetch {
		if (bereq.url == "/foo") {
			return (abandon);
		}
	}
	sub vcl_backend_response {
		if (bereq.url == "/bar") {
			return (abandon);
		}
	}
	sub vcl_backend_error {
		return (abandon);
	}
