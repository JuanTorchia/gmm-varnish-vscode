vcl 4.1;

import std;

	sub vcl_recv {
		if (req.url == "/five") {
			return(synth(200));
		}
	}

	sub vcl_backend_response {
		if (bereq.url == "/four") {
			set beresp.http.served-by
			    = regsub(std.fileread("${tmpdir}/m00004_file_four"),
				     "\R$", "");
		}
	}

	sub vcl_deliver {
		std.log(std.fileread("/this/file/should/not/exists"));
		if (req.url == "/one") {
			set resp.http.one = std.fileread("${tmpdir}/m00004_file_one");
		} else if (req.url == "/two") {
			set resp.http.two = std.fileread("${tmpdir}/m00004_file_two");
		} else if (req.url == "/three") {
			set resp.http.three = std.fileread("${tmpdir}/m00004_file_three");
		}
	}

	sub vcl_synth {
		set resp.body = "Response was served by "
			+ std.fileread("${tmpdir}/m00004_file_four");
		return(deliver);
	}
