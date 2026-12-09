vcl 4.1;

sub vcl_backend_response {
		set beresp.http.vbresp = "true";
		set beresp.ttl = 0.01s;
		set beresp.grace = 0s;
		set beresp.keep = 10m;
		set beresp.http.was-304 = beresp.was_304;
	}

	sub vcl_refresh_status {
		if (obj_stale.status == 200) {
			set beresp.http.vbref = "true";

			set beresp.http.http = obj_stale.http.from-bo;
			set beresp.http.age = obj_stale.age;
			set beresp.http.can_esi = obj_stale.can_esi;
			set beresp.http.grace = obj_stale.grace;
			set beresp.http.hits = obj_stale.hits;
			set beresp.http.keep = obj_stale.keep;
			set beresp.http.proto = obj_stale.proto;
			set beresp.http.reason = obj_stale.reason;
			set beresp.http.status = obj_stale.status;
			set beresp.http.storage = obj_stale.storage;
			set beresp.http.time = obj_stale.time;
			set beresp.http.ttl = obj_stale.ttl;
			set beresp.http.uncacheable = obj_stale.uncacheable;
		}
		return (merge);
	}
