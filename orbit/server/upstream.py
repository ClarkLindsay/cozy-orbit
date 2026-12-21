"""Talks to BookOrbit as the person who is signed in. Only their two sign-in cookies are ever passed on."""
import http.client
import json
import os
from urllib.parse import urlsplit

URL = urlsplit(os.environ.get("BOOKORBIT_URL", "http://bookorbit-app:3000"))
API = URL.path.rstrip("/") + "/api/v1/"
COOKIES = ("access_token", "refresh_token")


class Refused(Exception):
    def __init__(self, status):
        super().__init__("BookOrbit answered %d" % status)
        self.status = status


def cookies(header):
    parts = [p.strip() for p in (header or "").split(";")]
    return "; ".join(p for p in parts if p.partition("=")[0] in COOKIES)


def connect(timeout=30):
    kind = http.client.HTTPSConnection if URL.scheme == "https" else http.client.HTTPConnection
    return kind(URL.hostname, URL.port, timeout=timeout)


def ask(who, path, data=None, method=None):
    """The JSON BookOrbit answers with."""
    c = connect(8)
    try:
        body = json.dumps(data).encode() if data is not None else None
        c.request(method or ("POST" if body else "GET"), API + path, body, {"Cookie": who, "Content-Type": "application/json"} if body else {"Cookie": who})
        r = c.getresponse()
        out = r.read()
        if r.status >= 300:
            raise Refused(r.status)
        return json.loads(out) if out else None
    finally:
        c.close()
