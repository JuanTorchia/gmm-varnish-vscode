vcl 4.1;

import std;
	import debug;
	import vtc;

	sub vcl_recv {
		unset req.http.test;
	}

	sub vcl_deliver {
		if (req.url ~ "/veto") {
			debug.fail_task_fini();
		}
		if (req.url ~ "/ok") {
			debug.ok_task_fini();
		}
		std.rollback(req);
		set resp.http.test = req.http.test;
		vtc.workspace_alloc(client, -200);
	}
