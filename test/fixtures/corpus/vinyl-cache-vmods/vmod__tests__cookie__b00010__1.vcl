vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		set resp.http.x-date = cookie.format_date(now, 1d);
	}
