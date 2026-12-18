# server.py <port> <cert> <key>: the film's webmail (mail.example.net, mapped to this port by Chrome's
# --host-resolver-rules) over HTTPS. The page (index.html) gets the film account's live confirmation link, read at
# request time from TUT_CONFIRM_FILE ("<lang> <email> <id> <confirmed> <url>" lines; never printed or logged).
import http.server, json, os, pathlib, ssl, sys
HERE = pathlib.Path(__file__).parent
port, cert, key = int(sys.argv[1]), sys.argv[2], sys.argv[3]
LANG = os.environ.get("TUT_LANG", "ar")
def link():
    try:
        for line in open(os.environ["TUT_CONFIRM_FILE"]):
            f = line.split()
            if len(f) >= 5 and f[0] == LANG and f[4].startswith("https://faqieh.com/"):
                return f[4]
    except OSError:
        pass
    return f"https://faqieh.com/{LANG}/users/confirmation"
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass
    def do_GET(self):
        p = self.path.split("?")[0]
        if p in ("/", "/index.html"):
            body = (HERE / f"index-{LANG}.html").read_text().replace("{{CONFIRM_URL}}", link()).encode()
            ctype = "text/html; charset=utf-8"
        elif p == "/logo.png":
            body, ctype = (HERE / "logo.png").read_bytes(), "image/png"
        elif p == "/favicon.ico":
            body, ctype = (HERE / "favicon.svg").read_bytes(), "image/svg+xml"
        else:
            self.send_response(404); self.end_headers(); return
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), H)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain(cert, key)
srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
srv.serve_forever()
