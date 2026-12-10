vcl 4.1;

import blob;
	backend b None;

	sub vcl_init {
	  new id = blob.blob(IDENTITY,
				 "The quick brown fox jumps over the lazy dog");
	  new idpieces
	    = blob.blob(IDENTITY, "" + server.identity + " "
				      + server.identity + "");
	  new idempty = blob.blob(IDENTITY, "");
	  new idparam
	    = blob.blob(encoded="" + server.identity + " " + server.identity
			    + "", decoding=IDENTITY);

	  new hexuc = blob.blob(HEX, "666F6F206261722062617A2071757578");
	  new hexlc = blob.blob(HEX, "666f6f206261722062617a2071757578");
	  new hexmix = blob.blob(HEX, "666F6F206261722062617a2071757578");

	  new b64 = blob.blob(BASE64, "L0hlbGxvIHdvcmxkLw==");

	  new b64nopad = blob.blob(BASE64URLNOPAD, "L0hlbGxvIHdvcmxkLw");

	  new hexall = blob.blob(HEX, "000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F202122232425262728292A2B2C2D2E2F303132333435363738393A3B3C3D3E3F404142434445464748494A4B4C4D4E4F505152535455565758595A5B5C5D5E5F606162636465666768696A6B6C6D6E6F707172737475767778797A7B7C7D7E7F808182838485868788898A8B8C8D8E8F909192939495969798999A9B9C9D9E9FA0A1A2A3A4A5A6A7A8A9AAABACADAEAFB0B1B2B3B4B5B6B7B8B9BABBBCBDBEBFC0C1C2C3C4C5C6C7C8C9CACBCCCDCECFD0D1D2D3D4D5D6D7D8D9DADBDCDDDEDFE0E1E2E3E4E5E6E7E8E9EAEBECEDEEEFF0F1F2F3F4F5F6F7F8F9FAFBFCFDFEFF");
	  new b64all = blob.blob(BASE64, "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+P0BBQkNERUZHSElKS0xNTk9QUVJTVFVWV1hZWltcXV5fYGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn+AgYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/w==");
	}

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	  set resp.http.id = blob.encode(IDENTITY, blob=id.get());
	  set resp.http.idpieces = blob.encode(IDENTITY, blob=idpieces.get());
	  set resp.http.idparam = blob.encode(IDENTITY, blob=idparam.get());
	  set resp.http.idempty = blob.encode(IDENTITY, blob=idempty.get());
	  set resp.http.hexuc = blob.encode(IDENTITY, blob=hexuc.get());
	  set resp.http.hexlc = blob.encode(IDENTITY, blob=hexlc.get());
	  set resp.http.hexmix = blob.encode(IDENTITY, blob=hexmix.get());
	  set resp.http.b64 = blob.encode(IDENTITY, blob=b64.get());
	  set resp.http.b64nopad = blob.encode(IDENTITY, blob=b64nopad.get());

	  set resp.http.allhex2b64func = blob.encode(BASE64,
						     blob=hexall.get());
	  set resp.http.allb642hexlcfunc = blob.encode(HEX,
						       blob=b64all.get());
	  set resp.http.allhex2b64meth = hexall.encode(BASE64);
	  set resp.http.allb642hexmeth = b64all.encode(HEX);
	  set resp.http.allb642hexlcmeth = b64all.encode(HEX, LOWER);

	  set resp.http.id2id = id.encode(IDENTITY);
	  set resp.http.id2b64 = id.encode(BASE64);
	  set resp.http.id2b64url = id.encode(BASE64URL);
	  set resp.http.id2b64urlnopad = id.encode(BASE64URLNOPAD);
	  set resp.http.id2hex = id.encode(HEX);
	  set resp.http.id2hexuc = id.encode(HEX, UPPER);
	  set resp.http.id2hexlc = id.encode(HEX, LOWER);

	}
