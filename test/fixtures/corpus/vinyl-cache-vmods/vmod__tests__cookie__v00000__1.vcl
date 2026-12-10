vcl 4.1;

import cookie;
	backend be none;
	sub vcl_recv { return (synth(200)); }
	sub vcl_synth {
		cookie.set("cookie1", "value1");
		cookie.set("cookie2", "value2");
		cookie.set("cookie3", "value3");

		cookie.filter_re("noop");
		cookie.keep_re("cook");
		set resp.http.get = cookie.get_re("cookie");
	}
