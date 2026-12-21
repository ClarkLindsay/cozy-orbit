"""Serves the BookOrbit edition: the page itself, the few parts of BookOrbit's API it needs, and books in a size a browser
can open (files.py). People sign in with their BookOrbit account; nothing about it is stored here."""
import gzip
import hashlib
import json
import mimetypes
import os
import posixpath
import re
import sys
import time
import zipfile
from email.utils import formatdate
from http.client import HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

import desk
import files
import places
from upstream import API, Refused, ask, connect, cookies

ROOT, SECTIONS = Path(os.environ.get("SITE_DIR", "/site")), Path(os.environ.get("SECTIONS_FILE", "/config/sections.json"))
PORT = int(os.environ.get("PORT", "8098"))
N = r"[1-9]\d{0,9}"
# all the page may ask BookOrbit for; anything else stays out of reach from here
ALLOWED = [(m, re.compile(p)) for m, p in (
    ("GET", r"auth/(login-options|me)"), ("POST", r"auth/(login|refresh|logout)"), ("POST", r"books/query"),
    ("GET", r"books/%s(/thumbnail)?" % N), ("GET", r"books/files/%s/serve" % N), ("GET", r"collections"), ("GET", r"libraries"),
    ("POST", r"collections/%s/books/query" % N),
    # and what BookOrbit's own reader asks for
    ("GET", r"app-info|auth/setup-status|reading-progress|fonts(/.+)?|server-fonts(/.+)?|reader/.+|user-preferences/[a-z-]+"),
    ("GET", r"books/%s/[a-z][a-z/-]*|books/files/%s/(?!download)[a-z-]+" % (N, N)), ("GET", r"epub/%s/.+" % N), ("GET", r"(cbz|djvu)/files/%s/.+" % N),
    ("GET", r"tts/(voices|providers|preferences|position|text)(/.+)?"), ("POST", r"tts/(synthesize(/captioned)?|preview)"),
    ("PUT|DELETE", r"tts/(preferences|position)(/.+)?"), ("PUT", r"reading-progress|user-preferences/[a-z-]+"),
    ("PUT|PATCH|DELETE", r"reader/(defaults|preferences)/[\w-]+"),
    ("POST|PATCH|DELETE", r"books/%s/(annotations|bookmarks|sessions)(/[\w-]+)?" % N),
    ("GET", r"audiobooks/%s/(manifest|assets/[\w-]+/content)" % N), ("GET|PUT|DELETE", r"audiobooks/%s/playback-state" % N),
    ("GET|POST|PATCH|DELETE", r"audiobooks/%s/bookmarks(/[\w-]+)?" % N),
    ("POST", r"books/files/%s/(progress|sessions)" % N), ("PATCH", r"books/%s/(status|personal-rating|personal-note)" % N))]
READER = re.compile(r"/read/%s/%s|/assets/[\w./-]+|/theme-init\.js|/favicon\.svg" % (N, N))       # its page and code
PASS_ON = ("Content-Type", "Range", "If-None-Match", "If-Modified-Since", "If-Range", "Accept", "Accept-Language")
PASS_BACK = ("Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Cache-Control", "Retry-After", "Last-Modified",
             "Content-Encoding", "Vary", "Content-Security-Policy", "Content-Disposition")
TEXT = {".js", ".mjs", ".css", ".html", ".json", ".svg", ".wasm", ".webmanifest", ".txt", ".md", ".bin", ".nnue"}
for ext, kind in ((".js", "text/javascript"), (".mjs", "text/javascript"), (".wasm", "application/wasm"),
                  (".webmanifest", "application/manifest+json"), (".woff2", "font/woff2")):
    mimetypes.add_type(kind, ext)

SITE = {}
for f in ROOT.rglob("*"):                               # all read once at start: only these can ever be served
    if f.is_file():
        raw = f.read_bytes()
        less = gzip.compress(raw, 6) if f.suffix.lower() in TEXT and len(raw) > 1000 else None
        SITE["/" + f.relative_to(ROOT).as_posix()] = (
            raw, less if less and len(less) < len(raw) * 0.95 else None, mimetypes.guess_type(f.name)[0] or "application/octet-stream",
            '"%s"' % hashlib.sha256(raw).hexdigest()[:20], formatdate(f.stat().st_mtime, usegmt=True))
for name in ("/apple-touch-icon.png", "/apple-touch-icon-precomposed.png", "/favicon.ico"):    # what Safari looks for
    SITE.setdefault(name, SITE["/icon-512.png"])


def log(*what):
    print(time.strftime("%H:%M:%S"), *(ascii(w)[1:-1] if isinstance(w, str) else w for w in what), flush=True)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 90

    def reply(self, code, data=None, extra=()):
        body = b"" if data is None else json.dumps(data).encode()
        self.send_response(code)
        for k, v in {"Content-Type": "application/json", "Content-Length": str(len(body)), "Cache-Control": "no-store", **dict(extra)}.items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def end_headers(self):
        for k, v in (("X-Frame-Options", self.framed), ("X-Robots-Tag", "noindex"), ("X-Content-Type-Options", "nosniff"), ("Referrer-Policy", "no-referrer")):
            self.send_header(k, v)
        super().end_headers()

    def secure(self):
        return self.headers.get("X-Forwarded-Proto", "").partition(",")[0].strip().lower() == "https"

    def handle_one(self):
        url = urlsplit(self.path)
        if self.headers.get("X-Forwarded-Proto") == "http":                # through a tunnel or proxy, only https
            self.close_connection = True
            host = re.sub(r"[^A-Za-z0-9.:-]", "", self.headers.get("Host") or "")
            return self.reply(308, extra=(("Location", "https://%s/" % host),))
        size = self.headers.get("Content-Length") or "0"
        if self.command not in ("GET", "HEAD"):
            origin = self.headers.get("Origin")
            if not size.isdigit() or int(size) > 1_000_000 or self.headers.get("Transfer-Encoding") or (
                    origin and urlsplit(origin).netloc != self.headers.get("Host")):
                self.close_connection = True
                return self.reply(400)
            body = self.rfile.read(int(size))
        else:
            body = None
        path = url.path
        who = cookies(self.headers.get("Cookie"))
        if path.startswith("/api/orbit/"):
            return self.own(path[len("/api/orbit/"):], parse_qs(url.query), who, body)
        if path.startswith("/api/"):
            return self.pass_on(path, url.query, who, body)
        if body is not None:
            return self.reply(405)
        if path == "/registerSW.js":                                    # its offline copy would take this page's place
            return self.reply(200, extra=(("Content-Type", "text/javascript"),))
        if path not in SITE and READER.fullmatch(path) and ".." not in path:
            return self.fetch(path, url.query, who, None)
        self.static(posixpath.normpath(unquote(path)))

    def answer(self):
        try:
            self.handle_one()
        except Refused as e:
            self.reply(e.status if e.status in (401, 403, 404, 429) else 502)
        except ConnectionError:
            self.close_connection = True
        except (OSError, HTTPException) as e:
            log("no answer from BookOrbit:", repr(e)[:200])
            self.close_connection = True
            if not getattr(self, "_headers_buffer", None) and not self.sent:
                self.reply(502)

    sent, framed = False, "DENY"

    def send_response(self, *a):
        self.sent = True
        super().send_response(*a)

    def do_GET(self):
        self.sent, self.framed = False, "DENY"
        self.answer()

    do_HEAD = do_POST = do_PUT = do_PATCH = do_DELETE = do_GET

    # BookOrbit ---------------------------------------------------------------------------------------------------------
    def pass_on(self, path, query, who, body):
        rest = path[len("/api/v1/"):] if path.startswith("/api/v1/") else ""
        if ".." in re.split(r"[/\\]", unquote(unquote(rest))) or not any(self.command in m.split("|") and p.fullmatch(rest) for m, p in ALLOWED):
            return self.reply(404)
        self.fetch(API + rest, query, who, body)

    def fetch(self, path, query, who, body):
        self.framed = "SAMEORIGIN"                                       # only this page may show it inside itself
        head = {k: self.headers[k] for k in PASS_ON if self.headers.get(k)}
        head.update({"Cookie": who, "Accept-Encoding": "gzip" if "gzip" in self.headers.get("Accept-Encoding", "") and "Range" not in head else "identity", "User-Agent": self.headers.get("User-Agent", "")[:300],
                     "X-Forwarded-For": self.headers.get("CF-Connecting-IP") or self.client_address[0],
                     "X-Forwarded-Proto": "https" if self.secure() else "http"})
        c = connect(60)
        try:
            c.request(self.command, path + ("?" + query if query else ""), body, head)
            r = c.getresponse()
            self.send_response(r.status)
            for k in PASS_BACK:
                if r.getheader(k):
                    self.send_header(k, r.getheader(k))
            for k, v in r.getheaders():
                if k.lower() == "set-cookie":
                    self.send_header(k, v + ("; Secure" if self.secure() and "secure" not in v.lower() else ""))
            if r.getheader("Content-Length") is None and r.status not in (204, 304):
                self.close_connection = True
                self.send_header("Connection", "close")
            self.end_headers()
            while part := r.read(1 << 18):
                self.wfile.write(part)
        finally:
            c.close()

    # what BookOrbit doesn't have ---------------------------------------------------------------------------------------
    def own(self, what, query, who, body):
        if what == "health":
            return self.reply(200, {"ok": True, "desk": desk.HERE})
        if not who:
            return self.reply(401)
        if what == "sections" and body is None:         # your own rules for the sections, when there are any
            ask(who, "auth/me")
            try:
                return self.reply(200, json.loads(SECTIONS.read_text(encoding="utf-8-sig")))
            except FileNotFoundError:
                return self.reply(200, {})
            except (OSError, ValueError) as e:
                log("sections.json can't be read:", repr(e)[:200])
                return self.reply(200, {})
        if m := re.fullmatch(r"files/(%s)" % N, what):
            return self.book(int(m[1]), query.get("format", [""])[0], "small" in query, who)
        if m := re.fullmatch(r"places/(%s)/(%s)" % (N, N), what):
            book, file = int(m[1]), int(m[2])
            if body is None:
                return self.reply(200, places.place(who, file))
            try:
                d = json.loads(body)
                result = places.offer(who, book, file, d)
            except (ValueError, KeyError, TypeError, AttributeError):
                return self.reply(400)
            log("book %d at %.2f%%: %s" % (book, float(d["progress"]) * 100, result))
            return self.reply(200, {"result": result})
        if desk.HERE and (m := re.fullmatch(r"desk/((?:feeds|podcasts|catalog|mediathek|fulltext):[A-Za-z]+)", what)) and body is not None:
            return self.desk("/call/" + m[1], who, body)
        if desk.HERE and re.fullmatch(r"media/(img|proxy|subs|thumb|image|live)/[\w%.~/-]+", what) and body is None:
            return self.desk("/" + what, who)
        self.reply(404)

    def desk(self, path, who, body=None):
        c, r = desk.forward(self.command, path, who, body, self.headers.get("Range"))
        try:
            self.send_response(r.status)
            for k in ("Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "Last-Modified", "Content-Security-Policy"):
                if r.getheader(k):
                    self.send_header(k, r.getheader(k))
            self.send_header("Cache-Control", "private, max-age=86400" if path.startswith(("/media/img/", "/media/thumb/", "/media/image/")) and r.status == 200 else "no-store")
            if r.getheader("Content-Length") is None and r.status not in (204, 304):
                self.close_connection = True
                self.send_header("Connection", "close")
            self.end_headers()
            while self.command != "HEAD" and (part := r.read1(1 << 18)):
                self.wfile.write(part)
        finally:
            c.close()

    def book(self, file, kind, small, who):
        try:
            path = files.lighter(who, file, kind, small)
        except (zipfile.BadZipFile, ValueError, KeyError, NotImplementedError) as e:
            log("file %d stays as it is:" % file, repr(e)[:200])
            path = None
        if path is None:
            return self.pass_on("/api/v1/books/files/%d/serve" % file, "", who, None)
        with open(path, "rb") as f:
            self.send_response(200)
            self.send_header("Content-Type", "application/epub+zip" if kind == "epub" else "application/vnd.comicbook+zip")
            self.send_header("Content-Length", str(f.seek(0, 2)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            f.seek(0)
            while self.command != "HEAD" and (part := f.read(1 << 18)):
                self.wfile.write(part)

    # the page ----------------------------------------------------------------------------------------------------------
    def static(self, path):
        hit = SITE.get("/index.html" if path in ("/", ".", "//") else path)
        if not hit:
            return self.reply(404)
        raw, less, kind, tag, date = hit
        same = self.headers.get("If-None-Match") == tag
        data = less if less and "gzip" in (self.headers.get("Accept-Encoding") or "") else raw
        self.send_response(304 if same else 200)
        self.send_header("ETag", tag)
        self.send_header("Vary", "Accept-Encoding")
        fixed = path.startswith(("/dist/chunk-", "/data/", "/vendor/"))
        self.send_header("Cache-Control", "public, max-age=604800" if fixed else "no-cache")
        if not same:
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Last-Modified", date)
            if data is less:
                self.send_header("Content-Encoding", "gzip")
        self.end_headers()
        if self.command != "HEAD" and not same:
            self.wfile.write(data)

    def log_message(self, *a):
        pass


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        if not isinstance(sys.exception(), (ConnectionError, TimeoutError)):          # a phone that went away is no error
            super().handle_error(request, client_address)


if __name__ == "__main__":
    log("ready: %d files, %d MB" % (len(SITE), sum(len(v[0]) for v in SITE.values()) >> 20))
    desk.start()
    Server(("", PORT), Handler).serve_forever()
