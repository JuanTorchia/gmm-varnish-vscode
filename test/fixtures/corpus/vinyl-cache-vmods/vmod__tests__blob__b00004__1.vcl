vcl 4.1;

import blob;
	backend b None;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	    set req.http.pangram
	      = "The quick brown fox jumps over the lazy dog";
	    set req.http.hobbes =
{"Man is distinguished, not only by his reason, but by this singular passion from other animals, which is a lust of the mind, that by a perseverance of delight in the continued and indefatigable generation of knowledge, exceeds the short vehemence of any carnal pleasure."};
	    # hex encoding of all 256 byte values in descending order
	    set req.http.hexall =
{"fffefdfcfbfaf9f8f7f6f5f4f3f2f1f0efeeedecebeae9e8e7e6e5e4e3e2e1e0dfdedddcdbdad9d8d7d6d5d4d3d2d1d0cfcecdcccbcac9c8c7c6c5c4c3c2c1c0bfbebdbcbbbab9b8b7b6b5b4b3b2b1b0afaeadacabaaa9a8a7a6a5a4a3a2a1a09f9e9d9c9b9a999897969594939291908f8e8d8c8b8a898887868584838281807f7e7d7c7b7a797877767574737271706f6e6d6c6b6a696867666564636261605f5e5d5c5b5a595857565554535251504f4e4d4c4b4a494847464544434241403f3e3d3c3b3a393837363534333231302f2e2d2c2b2a292827262524232221201f1e1d1c1b1a191817161514131211100f0e0d0c0b0a09080706050403020100"};

	    set resp.http.b64 =
	      blob.encode(BASE64, blob=blob.decode(IDENTITY, encoded=
						      req.http.pangram));

	    set resp.http.b64pos =
	      blob.encode(BASE64, DEFAULT, blob.decode(IDENTITY, encoded=
						       req.http.pangram));

	    set resp.http.b64hobbes =
	      blob.encode(BASE64, blob=blob.decode(IDENTITY, encoded=
						      req.http.hobbes));

	    set resp.http.b64all =
	      blob.encode(BASE64, blob=blob.decode(HEX,
						   encoded=req.http.hexall));

	    set resp.http.b64url =
	      blob.encode(BASE64URL,
			  blob=blob.decode(IDENTITY, encoded=req.http.pangram));

	    set resp.http.b64urlpos =
	      blob.encode(BASE64URL, DEFAULT,
			  blob.decode(IDENTITY, encoded=req.http.pangram));

	    set resp.http.b64urlhobbes =
	      blob.encode(BASE64URL,
			  blob=blob.decode(IDENTITY, encoded=req.http.hobbes));

	    set resp.http.b64urlall =
	      blob.encode(BASE64URL, blob=blob.decode(HEX,
						      encoded=req.http.hexall));

	    set resp.http.b64urlnopad =
	      blob.encode(BASE64URLNOPAD,
			  blob=blob.decode(IDENTITY, encoded=req.http.pangram));

	    set resp.http.b64urlnopadpos =
	      blob.encode(BASE64URLNOPAD, DEFAULT,
			  blob.decode(IDENTITY, encoded=req.http.pangram));

	    set resp.http.b64nopadhobbes =
	      blob.encode(BASE64URLNOPAD,
			  blob=blob.decode(IDENTITY, encoded=req.http.hobbes));

	    set resp.http.b64nopadall =
	      blob.encode(BASE64URLNOPAD,
			  blob=blob.decode(HEX, encoded=req.http.hexall));

	    set resp.http.b64empty =
	      blob.encode(BASE64, blob=blob.decode(IDENTITY, encoded=""));
	    set resp.http.urlempty =
	      blob.encode(BASE64URL, blob=blob.decode(IDENTITY, encoded=""));
	    set resp.http.nopadempty =
	      blob.encode(BASE64URLNOPAD,
			  blob=blob.decode(IDENTITY, encoded=""));

	    set resp.http.b64param =
	      blob.encode(blob=blob.decode(IDENTITY, encoded=req.http.pangram),
			  encoding=BASE64, case=DEFAULT);

	    set resp.http.b64urlparam =
	      blob.encode(blob=blob.decode(IDENTITY, encoded=req.http.pangram),
			  encoding=BASE64URL, case=DEFAULT);

	    set resp.http.b64urlnopadparam =
	      blob.encode(blob=blob.decode(IDENTITY, encoded=req.http.pangram),
			  encoding=BASE64URLNOPAD, case=DEFAULT);

	    set resp.http.b64xcode =
		blob.transcode(IDENTITY, BASE64,
			       encoded=req.url + "Hello world" + req.url);

	    set resp.http.b64urlxcode =
		blob.transcode(IDENTITY, BASE64URL,
			       encoded=req.url + "Hello world" + req.url);

	    set resp.http.b64urlnopadxcode =
	      blob.transcode(IDENTITY, BASE64URLNOPAD,
			     encoded=req.url + "Hello world" + req.url);

	    set resp.http.b64cfxcodeout =
	      blob.transcode(BASE64, BASE64CF,
			     encoded="+/Y=");

	    set resp.http.b64cfxcodein =
	      blob.transcode(BASE64CF, BASE64,
			     encoded="-~Y_");
	}
