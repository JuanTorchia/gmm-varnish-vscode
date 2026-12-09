vcl 4.1;

import vtc;

	backend be none;

	sub vcl_recv {
		return (fail);
	}

	sub vcl_hash {
		vtc.panic("unreachable");
	}
