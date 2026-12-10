vcl 4.1;

import blob;
	backend b None;

	sub vcl_init {
		# Byte values 0 up to 7
		new up07 = blob.blob(BASE64, "AAECAwQFBgc=");
		# Byte values 7 down to 0
		new down07 = blob.blob(BASE64, "BwYFBAMCAQA=");
	}

	sub vcl_recv {
		return(synth(200));
	}

	sub vcl_synth {
		set resp.http.up03
		    = blob.encode(BASE64, blob=blob.sub(up07.get(), 4B));
		set resp.http.down07060504
		    = blob.encode(BASE64, blob=blob.sub(down07.get(), 4B));
		set resp.http.up04050607
		    = blob.encode(BASE64,
				  blob=blob.sub(up07.get(), 4B, 4B));
		set resp.http.down03
		    = blob.encode(BASE64,
				  blob=blob.sub(down07.get(), 4B, 4B));
		set resp.http.up07
		    = blob.encode(BASE64, blob=blob.sub(up07.get(), 8B));
		set resp.http.down07
		    = blob.encode(BASE64, blob=blob.sub(down07.get(), 8B));
		set resp.http.zerobytes
		    = blob.encode(BASE64, blob=blob.sub(down07.get(), 0B));
		set resp.http.zerolen
		    = blob.length(blob.sub(down07.get(), 0B));
	}
