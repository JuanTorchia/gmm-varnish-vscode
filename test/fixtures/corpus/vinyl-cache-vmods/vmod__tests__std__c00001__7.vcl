vcl 4.1;

import std;
	import vtc;

	sub vcl_recv {
		vtc.workspace_alloc(client, 1000);
	}

	sub vcl_deliver {
		if (req.restarts == 0) {
			vtc.workspace_alloc(client, -10);
			std.rollback(req);
			return (restart);
		}
	}
