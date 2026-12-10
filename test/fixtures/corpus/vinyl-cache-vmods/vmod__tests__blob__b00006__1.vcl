vcl 4.1;

import blob;
	import std;
	backend b None;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	    set req.http.pangram = "The quick brown fox jumps over the lazy dog";
	    set req.http.hobbes =
{"Man is distinguished, not only by his reason, but by this singular passion from other animals, which is a lust of the mind, that by a perseverance of delight in the continued and indefatigable generation of knowledge, exceeds the short vehemence of any carnal pleasure."};
	    set req.http.umlauts = "Übergrößenträger";
	    set req.http.phkspeak = "småbørnspædagog";
	    set req.http.utf8 = "日扼語";

	    # base64 encoding of all 256 byte values in ascending order
	    set req.http.b64all =
{"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+P0BBQkNERUZHSElKS0xNTk9QUVJTVFVWV1hZWltcXV5fYGFiY2RlZmdoaWprbG1ub3BxcnN0dXZ3eHl6e3x9fn+AgYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/w=="};

	    set resp.http.url =
	      blob.encode(URL, blob=blob.decode(IDENTITY,
						encoded=req.http.pangram));

	    set resp.http.urllc =
	      blob.encode(URL, LOWER, blob.decode(IDENTITY,
						  encoded=req.http.pangram));

	    set resp.http.urluc =
	      blob.encode(URL, UPPER, blob.decode(IDENTITY,
						  encoded=req.http.pangram));

	    set resp.http.hobbes =
	      blob.encode(URL, blob=blob.decode(IDENTITY,
						encoded=req.http.hobbes));

	    set resp.http.hobbeslc =
	      blob.encode(URL, LOWER, blob.decode(IDENTITY,
						  encoded=req.http.hobbes));

	    set resp.http.hobbesuc =
	      blob.encode(URL, UPPER, blob.decode(IDENTITY,
						  encoded=req.http.hobbes));

	    set resp.http.umlauts =
	      blob.encode(URL, blob=blob.decode(IDENTITY,
						encoded=req.http.umlauts));

	    set resp.http.umlautslc =
	      blob.encode(URL, LOWER, blob.decode(IDENTITY,
						  encoded=req.http.umlauts));

	    set resp.http.umlautsuc =
	      blob.encode(URL, UPPER, blob.decode(IDENTITY,
						  encoded=req.http.umlauts));

	    set resp.http.phk =
	      blob.encode(URL, blob=blob.decode(IDENTITY,
						encoded=req.http.phkspeak));

	    set resp.http.phklc =
	      blob.encode(URL, LOWER, blob.decode(IDENTITY,
						  encoded=req.http.phkspeak));

	    set resp.http.phkuc =
	      blob.encode(URL, UPPER, blob.decode(IDENTITY,
						  encoded=req.http.phkspeak));

	    set resp.http.utf8 =
	      blob.encode(URL, blob=blob.decode(IDENTITY,
						encoded=req.http.utf8));

	    set resp.http.utf8lc =
	      blob.encode(URL, LOWER, blob.decode(IDENTITY,
						  encoded=req.http.utf8));

	    set resp.http.utf8uc =
	      blob.encode(URL, UPPER, blob.decode(IDENTITY,
						  encoded=req.http.utf8));

	    set resp.http.all =
	      blob.encode(URL, blob=blob.decode(BASE64,
						encoded=req.http.b64all));

	    set resp.http.all-lc =
	      blob.encode(URL, LOWER, blob.decode(BASE64,
						  encoded=req.http.b64all));

	    set resp.http.all-uc =
	      blob.encode(URL, UPPER, blob.decode(BASE64,
						  encoded=req.http.b64all));

	    set resp.http.empty =
	      blob.encode(URL, blob=blob.decode(IDENTITY, encoded=""));

	    set resp.http.empty-lc =
	      blob.encode(URL, LOWER, blob.decode(IDENTITY, encoded=""));

	    set resp.http.empty-uc =
	      blob.encode(URL, UPPER, blob.decode(IDENTITY, encoded=""));

	    set resp.http.urllcparam =
	      blob.encode(blob=blob.decode(IDENTITY, encoded=req.http.pangram),
			  encoding=URL, case=LOWER);

	    set resp.http.urlucparam =
	      blob.encode(blob=blob.decode(IDENTITY, encoded=req.http.pangram),
			  encoding=URL, case=UPPER);
	}
