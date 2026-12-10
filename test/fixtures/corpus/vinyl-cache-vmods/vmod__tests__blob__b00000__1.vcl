vcl 4.1;

import blob;
	backend b None;

	sub vcl_recv {
	  return(synth(200));
	}

	sub vcl_synth {
	    set resp.http.id =
	      blob.encode(IDENTITY, blob=blob.decode(IDENTITY,
			encoded="The quick brown fox jumps over the lazy dog"));

	    set resp.http.hobbes =
	      blob.encode(IDENTITY, blob=blob.decode(IDENTITY, encoded=
{"Man is distinguished, not only by his reason, but by this singular passion from other animals, which is a lust of the mind, that by a perseverance of delight in the continued and indefatigable generation of knowledge, exceeds the short vehemence of any carnal pleasure."}));

	    set resp.http.list =
	      blob.encode(IDENTITY, blob=blob.decode(IDENTITY, encoded=
			      "" + req.http.unset + req.url +
			      "The quick brown fox jumps over " +
			      req.http.unset + "" + req.http.unset + "" +
			      "the lazy dog" + req.url + req.http.unset + ""));

	    set resp.http.empty =
	      blob.encode(IDENTITY, blob=blob.decode(IDENTITY, encoded=""));

	    set resp.http.undef =
	      blob.encode(IDENTITY, blob=blob.decode(IDENTITY,
						     encoded=req.http.unset));

	    set resp.http.emptylist =
	      blob.encode(IDENTITY, blob=blob.decode(IDENTITY,
			  encoded=req.http.unset + "" + req.http.unset + ""));

	    set resp.http.param =
	      blob.encode(blob=
			      blob.decode(encoded=
				 "The quick brown fox jumps over the lazy dog",
					    decoding=IDENTITY),
			      encoding=IDENTITY);

	    set resp.http.paramlist =
	      blob.encode(IDENTITY, blob=blob.decode(encoded=
			      "" + req.http.unset + req.url +
			      "The quick brown fox jumps over " +
			      req.http.unset + "" + req.http.unset + "" +
			      "the lazy dog" + req.url + req.http.unset + "",
			      decoding=IDENTITY));

	    set resp.http.truncated =
	      blob.encode(IDENTITY,
			  blob=blob.decode(HEX, encoded="666f6f00626172"));

	    set resp.http.pos =
	      blob.encode(IDENTITY, DEFAULT, blob.decode(IDENTITY,
							 encoded="foobar"));
	}
