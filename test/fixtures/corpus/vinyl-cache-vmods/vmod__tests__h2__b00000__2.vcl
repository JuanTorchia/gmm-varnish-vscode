vcl 4.1;

import h2;

	backend proforma none;

	sub vcl_recv {
		return(synth(200));
	}

	sub vcl_synth {
		set resp.http.rapid-reset-o = h2.rapid_reset(10ms);
		set resp.http.rapid-reset-n = h2.rapid_reset();
		set resp.http.rapid-reset-limit-o = h2.rapid_reset_limit(10);
		set resp.http.rapid-reset-limit-n = h2.rapid_reset_limit();
		set resp.http.rapid-reset-period-o = h2.rapid_reset_period(10s);
		set resp.http.rapid-reset-period-n = h2.rapid_reset_period();
		set resp.http.rapid-reset-budget = h2.rapid_reset_budget();
		set resp.body = "";
		return (deliver);
	}
