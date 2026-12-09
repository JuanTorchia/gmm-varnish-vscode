vcl 4.1;

sub vcl_backend_response {
		if (beresp.http.foo ~ "b" + "ar") {
			set beresp.http.foo1 = "1";
		} else {
			set beresp.status = 999;
		}
		if (beresp.http.bar !~ "bar") {
			set beresp.http.bar1 = "2";
		} else {
			set beresp.status = 999;
		}
	}
