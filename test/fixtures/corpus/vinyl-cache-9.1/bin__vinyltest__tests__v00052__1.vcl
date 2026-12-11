vcl 4.1;

sub vcl_hit {
		set req.http.Hit-Storage = obj.storage;
	}

	sub vcl_backend_response {
		set beresp.http.Default-Storage = beresp.storage;
		if (bereq.method == "GET") {
			set beresp.storage = storage.Transient;
		}
	}

	sub vcl_deliver {
		set resp.http.Deliver-Storage = obj.storage;
		if (req.http.Hit-Storage) {
			set resp.http.Hit-Storage = req.http.Hit-Storage;
		}
	}
