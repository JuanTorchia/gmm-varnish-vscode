vcl 4.1;

import directors;

	sub vcl_recv {
		return (pass);
	}

	sub vcl_backend_response {
		set beresp.http.X-Backend-Name = bereq.backend;
	}
