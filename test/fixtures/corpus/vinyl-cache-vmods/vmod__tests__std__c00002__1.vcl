vcl 4.1;

import std;
	backend default None;

	sub vcl_recv {
	    # Silently ignored for a UDS
	    std.set_ip_tos(0);
	    return(synth(200));
	}
