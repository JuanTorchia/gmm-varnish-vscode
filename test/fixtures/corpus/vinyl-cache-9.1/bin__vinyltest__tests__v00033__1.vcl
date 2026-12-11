vcl 4.1;

sub vcl_backend_response {
		set beresp.http.foo =
		    storage.Transient.used_space +
		    1 B + 1 KB + 1 MB + 1GB + 1TB;
		if (bereq.url == "/foo") {
			set beresp.storage = storage.Transient;
		}
	}
	sub vcl_deliver {
		set resp.http.bar = storage.Transient.used_space > 0B;
	}
