vcl 4.1;

import blob;
	backend b None;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	    set req.http.foobar = "foo:bar:baz:quux";
	    set req.http.hobbes =
{"Man is distinguished, not only by his reason, but by this singular passion from other animals, which is a lust of the mind, that by a perseverance of delight in the continued and indefatigable generation of knowledge, exceeds the short vehemence of any carnal pleasure."};
	    set req.http.hobbesb64 =
{"TWFuIGlzIGRpc3Rpbmd1aXNoZWQsIG5vdCBvbmx5IGJ5IGhpcyByZWFzb24sIGJ1dCBieSB0aGlzIHNpbmd1bGFyIHBhc3Npb24gZnJvbSBvdGhlciBhbmltYWxzLCB3aGljaCBpcyBhIGx1c3Qgb2YgdGhlIG1pbmQsIHRoYXQgYnkgYSBwZXJzZXZlcmFuY2Ugb2YgZGVsaWdodCBpbiB0aGUgY29udGludWVkIGFuZCBpbmRlZmF0aWdhYmxlIGdlbmVyYXRpb24gb2Yga25vd2xlZGdlLCBleGNlZWRzIHRoZSBzaG9ydCB2ZWhlbWVuY2Ugb2YgYW55IGNhcm5hbCBwbGVhc3VyZS4="};
	    set req.http.hexhobbes = "4d616e2069732064697374696e677569736865642c206e6f74206f6e6c792062792068697320726561736f6e2c2062757420627920746869732073696e67756c61722070617373696f6e2066726f6d206f7468657220616e696d616c732c2077686963682069732061206c757374206f6620746865206d696e642c20746861742062792061207065727365766572616e6365206f662064656c6967687420696e2074686520636f6e74696e75656420616e6420696e6465666174696761626c652067656e65726174696f6e206f66206b6e6f776c656467652c2065786365656473207468652073686f727420766568656d656e6365206f6620616e79206361726e616c20706c6561737572652e";
	    set req.http.hexalldown =
{"fffefdfcfbfaf9f8f7f6f5f4f3f2f1f0efeeedecebeae9e8e7e6e5e4e3e2e1e0dfdedddcdbdad9d8d7d6d5d4d3d2d1d0cfcecdcccbcac9c8c7c6c5c4c3c2c1c0bfbebdbcbbbab9b8b7b6b5b4b3b2b1b0afaeadacabaaa9a8a7a6a5a4a3a2a1a09f9e9d9c9b9a999897969594939291908f8e8d8c8b8a898887868584838281807f7e7d7c7b7a797877767574737271706f6e6d6c6b6a696867666564636261605f5e5d5c5b5a595857565554535251504f4e4d4c4b4a494847464544434241403f3e3d3c3b3a393837363534333231302f2e2d2c2b2a292827262524232221201f1e1d1c1b1a191817161514131211100f0e0d0c0b0a09080706050403020100"};
	    set req.http.hexallup =
{"000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff"};
	    set req.http.b64all =
{"AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLLMMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXXYYYYZZZZaaaabbbbccccddddeeeeffffgggghhhhiiiijjjjkkkkllllmmmmnnnnooooppppqqqqrrrrssssttttuuuuvvvvwwwwxxxxyyyyzzzz0000111122223333444455556666777788889999++++////"};
	    set req.http.b64allurl =
{"AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLLMMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXXYYYYZZZZaaaabbbbccccddddeeeeffffgggghhhhiiiijjjjkkkkllllmmmmnnnnooooppppqqqqrrrrssssttttuuuuvvvvwwwwxxxxyyyyzzzz0000111122223333444455556666777788889999----____"};

	  set resp.http.b64all2hex
	    = blob.transcode(BASE64, HEX, encoded=req.http.b64all);

	  set resp.http.b64all2hexuc
	    = blob.transcode(BASE64, HEX, UPPER, encoded=req.http.b64all);

	  set resp.http.b64all2hexlc
	    = blob.transcode(BASE64, HEX, LOWER, encoded=req.http.b64all);

	  set resp.http.b64allurl2hex
	    = blob.transcode(BASE64URL, HEX, encoded=req.http.b64allurl);

	  set resp.http.b64allurl2hexuc
	    = blob.transcode(BASE64URL, HEX, UPPER, encoded=req.http.b64allurl);

	  set resp.http.b64allurl2hexlc
	    = blob.transcode(BASE64URL, HEX, LOWER, encoded=req.http.b64allurl);

	  set resp.http.b64all2url
	    = blob.transcode(BASE64, URL, encoded=req.http.b64all);

	  set resp.http.b64all2urluc
	    = blob.transcode(BASE64, URL, UPPER, encoded=req.http.b64all);

	  set resp.http.b64all2urllc
	    = blob.transcode(BASE64, URL, LOWER, encoded=req.http.b64all);

	  set resp.http.b64allurl2url
	    = blob.transcode(BASE64URL, URL, encoded=req.http.b64allurl);

	  set resp.http.b64allurl2urluc
	    = blob.transcode(BASE64URL, URL, UPPER, encoded=req.http.b64allurl);

	  set resp.http.b64allurl2urllc
	    = blob.transcode(BASE64URL, URL, LOWER, encoded=req.http.b64allurl);

	  set resp.http.hexuc2hex
	    = blob.transcode(HEX, HEX, encoded="0123456789ABCDEF");

	  set resp.http.hexuc2hexuc
	    = blob.transcode(HEX, HEX, UPPER, encoded="0123456789ABCDEF");

	  set resp.http.hexlc2hexlc
	    = blob.transcode(HEX, HEX, LOWER, encoded="0123456789abcdef");

	  set resp.http.hexlc2hex
	    = blob.transcode(HEX, HEX, encoded="0123456789abcdef");

	  set resp.http.hexuc2hexlc
	    = blob.transcode(HEX, HEX, LOWER, encoded="0123456789ABCDEF");

	  set resp.http.hexlc2hexuc
	    = blob.transcode(HEX, HEX, UPPER, encoded="0123456789abcdef");

	  set resp.http.hexmix2hex
	    = blob.transcode(HEX, HEX, encoded="0123456789ABCdef");

	  set resp.http.hexmix2hexuc
	    = blob.transcode(HEX, HEX, UPPER, encoded="0123456789ABCdef");

	  set resp.http.hexmix2hexlc
	    = blob.transcode(HEX, HEX, LOWER, encoded="0123456789abcDEF");

	  set req.http.hexpart1 = "01234567";
	  set req.http.hexpart2 = "89abcdef";
	  set resp.http.hexparam
	    = blob.transcode(encoded="" + req.http.unset + ""
				 + req.http.unset + "" + req.http.hexpart1
				 + "" + req.http.unset + "" + req.http.unset
				 + req.http.hexpart2, decoding=HEX,
				 encoding=HEX, case=UPPER);

	  set resp.http.b642b64
	    = blob.transcode(BASE64, BASE64, encoded=
				 "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef"
				 + "ghijklmnopqrstuvwxyz0123456789+/");

	  set resp.http.b64url2b64url =
	    blob.transcode(BASE64URL, BASE64URL, encoded=
			       "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef"
			       + "ghijklmnopqrstuvwxyz0123456789-_");

	  set resp.http.b64urlnopad2b64urlnopad =
	    blob.transcode(BASE64URLNOPAD, BASE64URLNOPAD, encoded=
			       "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef"
			       + "ghijklmnopqrstuvwxyz0123456789-_");

	}
