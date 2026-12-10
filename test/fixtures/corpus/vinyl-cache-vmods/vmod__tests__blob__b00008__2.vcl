vcl 4.1;

import blob;
	backend b None;

	sub vcl_init {
	  new idempty = blob.blob(IDENTITY, "");

	  new hexuc = blob.blob(HEX, "666F6F206261722062617A2071757578");
	  new hexlc = blob.blob(HEX, "666f6f206261722062617a2071757578");
	}

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	  set resp.http.emptyid = idempty.encode(IDENTITY);
	  set resp.http.emptyb64 = idempty.encode(BASE64);
	  set resp.http.emptyb64url = idempty.encode(BASE64URL);
	  set resp.http.emptyb64urlnopad = idempty.encode(BASE64URLNOPAD);
	  set resp.http.emptyhex = idempty.encode(HEX);
	  set resp.http.emptyhexuc = idempty.encode(HEX, UPPER);
	  set resp.http.emptyhexlc = idempty.encode(HEX, LOWER);

	  set resp.http.hexuc2id = hexuc.encode(IDENTITY);
	  set resp.http.hexuc2b64 = hexuc.encode(BASE64);
	  set resp.http.hexuc2b64url = hexuc.encode(BASE64URL);
	  set resp.http.hexuc2b64nopad = hexuc.encode(BASE64URLNOPAD);
	  set resp.http.hexuc2hex = hexuc.encode(HEX);
	  set resp.http.hexuc2hexuc = hexuc.encode(HEX, UPPER);
	  set resp.http.hexuc2hexlc = hexuc.encode(HEX, LOWER);

	  set resp.http.hexlc2id = hexlc.encode(IDENTITY);
	  set resp.http.hexlc2b64 = hexlc.encode(BASE64);
	  set resp.http.hexlc2b64url = hexlc.encode(BASE64URL);
	  set resp.http.hexlc2b64nopad = hexlc.encode(BASE64URLNOPAD);
	  set resp.http.hexlc2hex = hexlc.encode(HEX);
	  set resp.http.hexlc2hexuc = hexlc.encode(HEX, UPPER);
	  set resp.http.hexlc2hexlc = hexlc.encode(HEX, LOWER);
	}
