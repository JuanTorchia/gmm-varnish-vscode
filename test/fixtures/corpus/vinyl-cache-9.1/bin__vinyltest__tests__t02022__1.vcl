vcl 4.1;

import vtc;
	sub vcl_recv {
		if (req.url == "/1") {
			vtc.barrier_sync("${b1_sock}");
		}
	}
	sub vcl_backend_response {
		if (bereq.url == "/2") {
			set beresp.storage = storage.rxbuf;
		} else {
			set beresp.storage = storage.main;
		}
	}
