vcl 4.1;

import h2;

	backend proforma none;

	sub vcl_recv {
		return(synth(200));
	}

	sub vcl_synth {
		set resp.http.http2-is = h2.is();
		set resp.body = "";
		return (deliver);
	}
