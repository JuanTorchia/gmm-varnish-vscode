vcl 4.1;

import std;
	import vtc;
	backend foo none;
	sub vcl_init {
		vtc.storage_lessspace(storage.Transient);
		vtc.storage_lessspace(storage.Synth);
	}
	sub vcl_recv {
		if (req.url == "/cov-backend") {
			return (hash);
		}
		if (req.url == "/cov-reqbody") {
			set req.storage = storage.Synth;
			std.cache_req_body(1M);
		}
		return (synth(888));
	}
	sub vcl_synth {
		if (! req.http.synth) {
			set resp.storage = storage.Transient;
		}
		set resp.body = "Custom vcl_synth's " + now + " body";
		set resp.http.storage = resp.storage;
		return (deliver);
	}
	sub vcl_backend_fetch {
		return (error(200));
	}
	sub vcl_backend_error {
		set beresp.storage = storage.Synth;
		set beresp.ttl = 1h;
	}
