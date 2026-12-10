vcl 4.1;

import blob;
    import std;

    ############################################################
    # top Usage section
    sub vcl_init {
	# Create blob objects from encodings such as base64 or hex.
	new myblob   = blob.blob(BASE64, "Zm9vYmFy");
	new yourblob = blob.blob(encoded="666F6F", decoding=HEX);
    }

    sub vcl_deliver {
	# The .get() method retrieves the BLOB from an object.
	set resp.http.MyBlob-As-Hex
	    = blob.encode(blob=myblob.get(), encoding=HEX);

	# The .encode() method efficiently retrieves an encoding.
	set resp.http.YourBlob-As-Base64 = yourblob.encode(BASE64);

	# decode() and encode() functions convert blobs to text and
	# vice versa at runtime.
	set resp.http.Base64-Encoded
	    = blob.encode(BASE64,
			  blob=blob.decode(HEX, encoded=req.http.Hex-Encoded));
    }

    sub vcl_recv {
	# transcode() converts from one encoding to another.
	set req.http.Hex-Encoded
	    = blob.transcode(decoding=BASE64, encoding=HEX, case=UPPER,
			     encoded="YmF6");

	# transcode() can replace other specific encoding/decoding
	# vmods - e.g. vmod_urlcode
	set req.url = blob.transcode(encoded=req.url, decoding=URL);
	set req.http.url_urlcoded
	    = blob.transcode(encoded=req.url, encoding=URL);
    }
    # get output from recv
    sub vcl_deliver {
	set resp.http.url_urlcoded = req.http.url_urlcoded;
    }

    ############################################################
    # IDENTITY
    sub vcl_deliver {
	set resp.http.Trunced-Foo1
	    = blob.encode(IDENTITY, blob=blob.decode(HEX,
						     encoded="666f6f00626172"));
	set resp.http.Trunced-Foo2
	    = blob.encode(blob=blob.decode(HEX, encoded="666f6f00626172"));
    }

    ############################################################
    # HEX
    sub vcl_deliver {
	set resp.http.First = "abc";
	set resp.http.Second = "def0";
	set resp.http.Hex-Decoded = blob.encode(
	    HEX,
	    blob=blob.decode(HEX, encoded=resp.http.First + resp.http.Second));
    }

    ############################################################
    # encode - also contains decode examples
    sub vcl_deliver {
	set resp.http.encode1
	    = blob.encode(HEX, blob=blob.decode(BASE64,
						encoded="Zm9vYmFyYmF6"));

	# same with named parameters
	set resp.http.encode2
	    = blob.encode(blob=blob.decode(encoded="Zm9vYmFyYmF6",
						   decoding=BASE64),
			      encoding=HEX);

	# convert blob to string
	set resp.http.encode3
	    = blob.encode(blob=blob.decode(encoded="foo"));
    }

    ############################################################
    # transcode
    sub vcl_deliver {
	set resp.http.Hex2Base64-1
	    = blob.transcode(HEX, BASE64, encoded="666f6f");

	# same with named parameters
	set resp.http.Hex2Base64-2
	    = blob.transcode(encoded="666f6f",
				 encoding=BASE64, decoding=HEX);

	# replacement for urlcode.decode("foo%20bar")
	set resp.http.urldecoded
	    = blob.transcode(encoded="foo%20bar", decoding=URL);

	# replacement for urlcode.encode("foo bar")
	set resp.http.urlencoded
	    = blob.transcode(encoded="foo bar", encoding=URL);
    }

    ############################################################
    # blob init + .get + .encode
    sub vcl_init {
	new theblob1 = blob.blob(BASE64, encoded="YmxvYg==");

	# same with named arguments
	new theblob2 = blob.blob(encoded="YmxvYg==", decoding=BASE64);

	# string as a blob
	new stringblob = blob.blob(encoded="bazz");
    }
    sub vcl_deliver {
	# .get
	set resp.http.The-Blob1 =
	    blob.encode(blob=theblob1.get());

	set resp.http.The-Blob2 =
	    blob.encode(blob=theblob2.get());

	set resp.http.The-Stringblob =
	    blob.encode(blob=stringblob.get());

	# .encode

	# blob as text
	set resp.http.The-Blob = theblob1.encode();

	# blob as base64
	set resp.http.The-Blob-b64 = theblob1.encode(BASE64);
    }
