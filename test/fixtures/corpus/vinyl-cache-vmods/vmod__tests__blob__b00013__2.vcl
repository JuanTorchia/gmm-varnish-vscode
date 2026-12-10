vcl 4.1;

import blob;
	import std;
	backend b None;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	    set req.http.b64all =
{"AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLLMMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXXYYYYZZZZaaaabbbbccccddddeeeeffffgggghhhhiiiijjjjkkkkllllmmmmnnnnooooppppqqqqrrrrssssttttuuuuvvvvwwwwxxxxyyyyzzzz0000111122223333444455556666777788889999++++////"};
	    set req.http.b64allurl =
{"AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJKKKKLLLLMMMMNNNNOOOOPPPPQQQQRRRRSSSSTTTTUUUUVVVVWWWWXXXXYYYYZZZZaaaabbbbccccddddeeeeffffgggghhhhiiiijjjjkkkkllllmmmmnnnnooooppppqqqqrrrrssssttttuuuuvvvvwwwwxxxxyyyyzzzz0000111122223333444455556666777788889999----____"};

	  set resp.http.b64all2hex
	    = blob.transcode(BASE64, HEX, length=8, encoded=req.http.b64all);

	  set resp.http.b64all2hexuc
	    = blob.transcode(BASE64, HEX, UPPER, 8, req.http.b64all);

	  set resp.http.b64all2hexlc
	    = blob.transcode(BASE64, HEX, LOWER, 8, req.http.b64all);

	  set resp.http.b64allurl2hex
	    = blob.transcode(BASE64URL, HEX, length=8,
			     encoded=req.http.b64allurl);

	  set resp.http.b64allurl2hexuc
	    = blob.transcode(BASE64URL, HEX, UPPER, 8, req.http.b64allurl);

	  set resp.http.b64allurl2hexlc
	    = blob.transcode(BASE64URL, HEX, LOWER, 8, req.http.b64allurl);

	  set resp.http.b64all2url
	    = blob.transcode(BASE64, URL, length=8, encoded=req.http.b64all);

	  set resp.http.b64all2urluc
	    = blob.transcode(BASE64, URL, UPPER, 8, req.http.b64all);

	  set resp.http.b64all2urllc
	    = blob.transcode(BASE64, URL, LOWER, 8, req.http.b64all);

	  set resp.http.b64allurl2url
	    = blob.transcode(BASE64URL, URL, length=8,
			     encoded=req.http.b64allurl);

	  set resp.http.b64allurl2urluc
	    = blob.transcode(BASE64URL, URL, UPPER, 8, req.http.b64allurl);

	  set resp.http.b64allurl2urllc
	    = blob.transcode(BASE64URL, URL, LOWER, 8, req.http.b64allurl);

	  set resp.http.hexuc2hex
	    = blob.transcode(HEX, HEX, length=10, encoded="0123456789ABCDEF");

	  set resp.http.hexuc2hexuc
	    = blob.transcode(HEX, HEX, UPPER, 10, "0123456789ABCDEF");

	  set resp.http.hexlc2hex
	    = blob.transcode(HEX, HEX, length=10, encoded="0123456789abcdef");

	  set resp.http.hexlc2hexlc
	    = blob.transcode(HEX, HEX, LOWER, 10, "0123456789abcdef");

	  set resp.http.hexuc2hexlc
	    = blob.transcode(HEX, HEX, LOWER, 9, "0123456789ABCDEF");

	  set resp.http.hexlc2hexuc
	    = blob.transcode(HEX, HEX, UPPER, 9, "0123456789abcdef");

	  set resp.http.hexmix2hex
	    = blob.transcode(HEX, HEX, length=13, encoded="0123456789abcDEF");

	  set resp.http.hexmix2hexuc
	    = blob.transcode(HEX, HEX, UPPER, 15, "0123456789ABCdef");

	  set resp.http.hexmix2hexlc
	    = blob.transcode(HEX, HEX, LOWER, 13, "0123456789abcDEF");

	  set req.http.hexpart1 = "01234567";
	  set req.http.hexpart2 = "89abcdef";
	  set resp.http.hexparam
	    = blob.transcode(encoded="" + req.http.unset + ""
				   + req.http.unset + "" + req.http.hexpart1
				   + "" + req.http.unset + "" + req.http.unset
				   + req.http.hexpart2, decoding=HEX,
				   encoding=HEX, length=10, case=UPPER);

	  set resp.http.b642b64
	    = blob.transcode(BASE64, BASE64, length=36, encoded=
				   "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef"
				   + "ghijklmnopqrstuvwxyz0123456789+/");

	  set resp.http.b64url2b64url =
	    blob.transcode(BASE64URL, BASE64URL, length=34, encoded=
				 "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef"
				 + "ghijklmnopqrstuvwxyz0123456789-_");

	  set resp.http.b64urlnopad2b64urlnopad =
	    blob.transcode(BASE64URLNOPAD, BASE64URLNOPAD, length=34, encoded=
				 "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef"
				 + "ghijklmnopqrstuvwxyz0123456789-_");

	}
