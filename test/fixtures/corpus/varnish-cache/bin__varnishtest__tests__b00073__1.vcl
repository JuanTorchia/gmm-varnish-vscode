vcl 4.1;

sub vcl_recv {
		return (pass);
	}
	sub vcl_backend_fetch {
		set bereq.http.connection = bereq.http.bereq-connection;
	}
	sub vcl_backend_response {
		if (bereq.http.unset-connection) {
			unset bereq.http.connection;
		}
		# NB: this overrides unconditionally on purpose
		set beresp.http.connection = bereq.http.beresp-connection;
	}
