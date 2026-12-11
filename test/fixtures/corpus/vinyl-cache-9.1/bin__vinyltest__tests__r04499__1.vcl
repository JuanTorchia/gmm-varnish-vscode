vcl 4.1;

import vtc;
	backend none none;
	sub vcl_init {
		vtc.storage_full(storage.Synth);
	}
	sub vcl_recv {
		return (synth(200));
	}
	sub vcl_synth {
		set resp.http.X-Storage = resp.storage;
		set resp.body = "synth body";
		return (deliver);
	}
