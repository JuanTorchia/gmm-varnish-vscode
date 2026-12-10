vcl 4.1;

import blob;
	backend b None;

	sub vcl_init {
	  new id = blob.blob(IDENTITY,
				 "The quick brown fox jumps over the lazy dog");
	  new url = blob.blob(URL, "foo%3Abar%3abaz%3Aquux");
	  new idempty = blob.blob(IDENTITY, "");
	  new hexuc = blob.blob(HEX, "666F6F206261722062617A2071757578");
	  new hexlc = blob.blob(HEX, "666f6f206261722062617a2071757578");
	}

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	  set resp.http.id2url = id.encode(URL);
	  set resp.http.id2urluc = id.encode(URL, UPPER);
	  set resp.http.id2urllc = id.encode(URL, LOWER);
	  set resp.http.emptyurl = idempty.encode(URL);
	  set resp.http.emptyurluc = idempty.encode(URL, UPPER);
	  set resp.http.emptyurllc = idempty.encode(URL, LOWER);
	  set resp.http.url = blob.encode(IDENTITY, blob=url.get());
	  set resp.http.hexuc2url = hexuc.encode(URL);
	  set resp.http.hexuc2urluc = hexuc.encode(URL, UPPER);
	  set resp.http.hexuc2urllc = hexuc.encode(URL, LOWER);
	  set resp.http.hexlc2url = hexlc.encode(URL);
	  set resp.http.hexlc2urluc = hexlc.encode(URL, UPPER);
	  set resp.http.hexlc2urllc = hexlc.encode(URL, LOWER);
	  set resp.http.url2id = url.encode(IDENTITY);
	  set resp.http.url2b64 = url.encode(BASE64);
	  set resp.http.url2b64url = url.encode(BASE64URL);
	  set resp.http.url2b64nopad = url.encode(BASE64URLNOPAD);
	  set resp.http.url2hex = url.encode(HEX);
	  set resp.http.url2hexuc = url.encode(HEX, UPPER);
	  set resp.http.url2hexlc = url.encode(HEX, LOWER);
	  set resp.http.url2url = url.encode(URL);
	  set resp.http.url2urluc = url.encode(URL, UPPER);
	  set resp.http.url2urllc = url.encode(URL, LOWER);
	}
