vcl 4.1;

import unix;

	sub vcl_backend_response {
		set beresp.http.b-uid = unix.uid();
		set beresp.http.b-gid = unix.gid();
		set beresp.http.b-user = unix.user();
		set beresp.http.b-group = unix.group();
	}

	sub vcl_deliver {
		set resp.http.c-uid = unix.uid();
		set resp.http.c-gid = unix.gid();
		set resp.http.c-user = unix.user();
		set resp.http.c-group = unix.group();
	}
