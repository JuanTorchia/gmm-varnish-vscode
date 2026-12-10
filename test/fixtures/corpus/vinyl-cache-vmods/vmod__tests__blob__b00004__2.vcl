vcl 4.1;

import blob;
	backend b None;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	    set req.http.foobarbazquux = "L0hlbGxvIHdvcmxkLw==";
	    set req.http.pangram
	      = "VGhlIHF1aWNrIGJyb3duIGZveCBqdW1wcyBvdmVyIHRoZSBsYXp5IGRvZw==";
	    set req.http.hobbes =
{"TWFuIGlzIGRpc3Rpbmd1aXNoZWQsIG5vdCBvbmx5IGJ5IGhpcyByZWFzb24sIGJ1dCBieSB0aGlzIHNpbmd1bGFyIHBhc3Npb24gZnJvbSBvdGhlciBhbmltYWxzLCB3aGljaCBpcyBhIGx1c3Qgb2YgdGhlIG1pbmQsIHRoYXQgYnkgYSBwZXJzZXZlcmFuY2Ugb2YgZGVsaWdodCBpbiB0aGUgY29udGludWVkIGFuZCBpbmRlZmF0aWdhYmxlIGdlbmVyYXRpb24gb2Yga25vd2xlZGdlLCBleGNlZWRzIHRoZSBzaG9ydCB2ZWhlbWVuY2Ugb2YgYW55IGNhcm5hbCBwbGVhc3VyZS4="};
	    set req.http.hobbesnopad = regsuball(req.http.hobbes, "=", "");
	    set req.http.all =
{"AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLLMMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXXYYYYZZZZaaaabbbbccccddddeeeeffffgggghhhhiiiijjjjkkkkllllmmmmnnnnooooppppqqqqrrrrssssttttuuuuvvvvwwwwxxxxyyyyzzzz0000111122223333444455556666777788889999++++////"};
	    set req.http.allurl =
{"AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLLMMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXXYYYYZZZZaaaabbbbccccddddeeeeffffgggghhhhiiiijjjjkkkkllllmmmmnnnnooooppppqqqqrrrrssssttttuuuuvvvvwwwwxxxxyyyyzzzz0000111122223333444455556666777788889999----____"};

	    set resp.http.dec = blob.encode(IDENTITY, blob=
				blob.decode(BASE64,
					    encoded=req.http.foobarbazquux));

	    set resp.http.dec2
	      = blob.encode(IDENTITY,
			    blob=blob.decode(BASE64, encoded=req.http.pangram));

	    set resp.http.b64dechobbes =
	      blob.encode(IDENTITY,
			  blob=blob.decode(BASE64, encoded=req.http.hobbes));

	    set resp.http.b64decall =
	      blob.encode(HEX, blob=blob.decode(BASE64, encoded=req.http.all));

	    set resp.http.urldechobbes =
	      blob.encode(IDENTITY, blob=blob.decode(BASE64URL,
						     encoded=req.http.hobbes));

	    set resp.http.urldecall =
	      blob.encode(HEX,
			  blob=blob.decode(BASE64URL, encoded=req.http.allurl));

	    set resp.http.nopaddechobbes =
	      blob.encode(IDENTITY,
			  blob=blob.decode(BASE64URLNOPAD,
					   encoded=req.http.hobbesnopad));

	    set resp.http.nopaddecall =
	      blob.encode(HEX,
			  blob=blob.decode(BASE64URLNOPAD,
					   encoded=req.http.allurl));

	    set resp.http.b64empty =
	      blob.encode(IDENTITY, blob=blob.decode(BASE64, encoded=""));
	    set resp.http.urlempty =
	      blob.encode(IDENTITY, blob=blob.decode(BASE64URL, encoded=""));
	    set resp.http.nopadempty =
	      blob.encode(IDENTITY,
			  blob=blob.decode(BASE64URLNOPAD, encoded=""));
	    set resp.http.emptypieces =
	      blob.encode(IDENTITY, blob=
	      blob.decode(BASE64, encoded=req.http.unset + "" + req.http.unset
				      + "" + req.http.unset + ""));

	    set resp.http.decenc
	      = blob.encode(BASE64,
			    blob=blob.decode(BASE64,
					     encoded=req.http.foobarbazquux));

	    set resp.http.l = "L";
	    set resp.http.dec2pieces
	      = blob.encode(IDENTITY, blob=blob.decode(BASE64,
				encoded=resp.http.l + "0hlbGxvIHdvcmxkLw=="));

	    set resp.http.pad = "==";
	    set resp.http.dec3pieces
	      = blob.encode(IDENTITY, blob=blob.decode(BASE64,
				encoded=resp.http.l + "0hlbGxvIHdvcmxkLw"
				+ resp.http.pad));

	    set resp.http.mid1 = "GxvI";
	    set resp.http.mid2 = "dvcmx";
	    set resp.http.dec7pieces
	      = blob.encode(IDENTITY, blob=blob.decode(BASE64,
				encoded=resp.http.l + "0hlb" + resp.http.mid1
				+ "H" + resp.http.mid2 + "kLw"
				+ resp.http.pad));

	    set resp.http.dec7param
	      = blob.encode(blob=blob.decode(encoded=resp.http.l + "0hlb"
				+ resp.http.mid1 + "H" + resp.http.mid2 + "kLw"
				+ resp.http.pad, decoding=BASE64),
				encoding=IDENTITY);

	    set resp.http.decnopad
	      = blob.encode(IDENTITY, blob=blob.decode(BASE64URLNOPAD,
						 encoded="L0hlbGxvIHdvcmxkLw"));

	    set resp.http.decnopad2pieces
	      = blob.encode(IDENTITY, blob=blob.decode(BASE64URLNOPAD,
			    encoded=resp.http.l + "0hlbGxvIHdvcmxkLw"));

	    set resp.http.decnopad6pieces
	      = blob.encode(IDENTITY, blob=blob.decode(BASE64URLNOPAD,
			    encoded=resp.http.l + "0hlb" + resp.http.mid1
				    + "H" + resp.http.mid2 + "kLw"));

	    set resp.http.decnopadlong
	      = blob.encode(IDENTITY,
		blob=blob.decode(BASE64URLNOPAD, encoded=
		"VGhlIHF1aWNrIGJyb3duIGZveCBqdW1wcyBvdmVyIHRoZSBsYXp5IGRvZw"
			       ));

	}
