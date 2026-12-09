vcl 4.1;

backend foo {
		.host = "${bad_backend}";
	}
	sub vcl_recv {
		return (synth(888));
	}

	sub vcl_synth {
		set resp.body = "Custom vcl_synth's body";
		return (deliver);
	}
