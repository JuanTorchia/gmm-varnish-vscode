vcl 4.1;

import blob;

	sub vcl_backend_response {
		set beresp.http.bereq_hash = blob.encode(HEX, blob=bereq.hash);
	}
	sub vcl_deliver {
		set resp.http.req_hash = blob.encode(HEX, blob=req.hash);
		set resp.http.req_hash-sf = req.hash;
	}
