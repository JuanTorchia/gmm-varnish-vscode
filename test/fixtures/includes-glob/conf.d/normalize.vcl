sub normalize_host {
    set req.http.host = std.tolower(req.http.host);
}
