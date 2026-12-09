vcl 4.1;

sub vcl_recv {
		return(pipe);
	}

	sub vcl_pipe {
		if (req.url == "/2") {
			set bereq.http.connection = req.http.connection;
		}
		set bereq.http.xid = bereq.xid;
	}
