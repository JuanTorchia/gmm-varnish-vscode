vcl 4.1;

import vtc;
	import proxy;

	sub vcl_deliver {
		set resp.http.is_ssl = proxy.is_ssl();
		set resp.http.client_has_cert_sess = proxy.client_has_cert_sess();
		set resp.http.client_has_cert_conn = proxy.client_has_cert_conn();
		set resp.http.ssl_verify_result = proxy.ssl_verify_result() == 0;
		set resp.http.alpn = proxy.alpn();
		set resp.http.authority = proxy.authority();
		set resp.http.ssl-version = proxy.ssl_version();
		set resp.http.cipher = proxy.ssl_cipher();
		set resp.http.key = proxy.cert_key();
		set resp.http.sign = proxy.cert_sign();
		set resp.http.cn = proxy.client_cert_cn();
		set resp.http.ws_free = vtc.workspace_free(session);
	}
