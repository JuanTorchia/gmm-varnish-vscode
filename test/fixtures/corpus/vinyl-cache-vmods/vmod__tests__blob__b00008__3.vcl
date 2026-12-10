vcl 4.1;

import blob;
	backend b None;

	sub vcl_init {
	  new b64 = blob.blob(BASE64, "L0hlbGxvIHdvcmxkLw==");
	  new b64url = blob.blob(BASE64URL, "L0hlbGxvIHdvcmxkLw==");
	  new b64nopad = blob.blob(BASE64URLNOPAD, "L0hlbGxvIHdvcmxkLw");
	}

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	  set resp.http.b642id = b64.encode(IDENTITY);
	  set resp.http.b642b64 = b64.encode(BASE64);
	  set resp.http.b642b64url = b64.encode(BASE64URL);
	  set resp.http.b642b64nopad = b64.encode(BASE64URLNOPAD);
	  set resp.http.b642hex = b64.encode(HEX);
	  set resp.http.b642hexuc = b64.encode(HEX, UPPER);
	  set resp.http.b642hexlc = b64.encode(HEX, LOWER);
	  set resp.http.b642url = b64.encode(URL);
	  set resp.http.b642urluc = b64.encode(URL, UPPER);
	  set resp.http.b642urllc = b64.encode(URL, LOWER);

	  set resp.http.b64url2id = b64url.encode(IDENTITY);
	  set resp.http.b64url2b64 = b64url.encode(BASE64);
	  set resp.http.b64url2b64url = b64url.encode(BASE64URL);
	  set resp.http.b64url2b64nopad = b64url.encode(BASE64URLNOPAD);
	  set resp.http.b64url2hex = b64url.encode(HEX);
	  set resp.http.b64url2hexuc = b64url.encode(HEX, UPPER);
	  set resp.http.b64url2hexlc = b64url.encode(HEX, LOWER);
	  set resp.http.b64url2url = b64url.encode(URL);
	  set resp.http.b64url2urluc = b64url.encode(URL, UPPER);
	  set resp.http.b64url2urllc = b64url.encode(URL, LOWER);

	  set resp.http.b64nopad2id = b64nopad.encode(IDENTITY);
	  set resp.http.b64nopad2b64 = b64nopad.encode(BASE64);
	  set resp.http.b64nopad2b64url = b64nopad.encode(BASE64URL);
	  set resp.http.b64nopad2b64nopad = b64nopad.encode(BASE64URLNOPAD);
	  set resp.http.b64nopad2hex = b64nopad.encode(HEX);
	  set resp.http.b64nopad2hexuc = b64nopad.encode(HEX, UPPER);
	  set resp.http.b64nopad2hexlc = b64nopad.encode(HEX, LOWER);
	  set resp.http.b64nopad2url = b64nopad.encode(URL);
	  set resp.http.b64nopad2urluc = b64nopad.encode(URL, UPPER);
	  set resp.http.b64nopad2urllc = b64nopad.encode(URL, LOWER);
	}
