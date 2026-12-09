vcl 4.1;

backend b1 {.host = "127.0.0.1";}
	backend b2 {.host = "[::1]:8080";}
	backend b3 {.host = "${localhost} 8081";}
	backend b4 {.host = "${localhost} http";}
	backend b5 {.host = "127.0.0.1";.port = "8081";}
	backend b6 {.host = "127.0.0.1";.port = "http";}
