"""Checks the server against the throwaway BookOrbit: docker compose -f orbit/dev/docker-compose.yml up -d, fill.py, then this."""
import http.client
import io
import json
import re
import zipfile

HOST, OK, BAD = ("127.0.0.1", 3998), 0, 0


def check(what, good, saw=""):
    global OK, BAD
    OK, BAD = OK + bool(good), BAD + (not good)
    if not good:
        print("FAILED:", what, saw)


class Person:
    def __init__(self):
        self.jar = {}

    def ask(self, method, path, data=None, **head):
        c = http.client.HTTPConnection(*HOST, timeout=60)
        head = {k.replace("_", "-"): v for k, v in head.items()}
        sent = {"Cookie": "; ".join("%s=%s" % i for i in self.jar.items()), "Content-Type": "application/json", **head}
        c.request(method, path, json.dumps(data) if data is not None else None, sent)
        r = c.getresponse()
        body = r.read()
        self.set = [v for k, v in r.getheaders() if k.lower() == "set-cookie"]
        for v in self.set:
            k, _, val = v.partition(";")[0].partition("=")
            self.jar[k] = val
        self.head = r.headers
        c.close()
        try:
            return r.status, json.loads(body)
        except ValueError:
            return r.status, body


ada, nobody = Person(), Person()
for path in ("/api/v1/auth/me", "/api/orbit/sections", "/api/orbit/files/1?format=epub", "/api/orbit/places/1/1"):
    check("signed out: " + path, nobody.ask("GET", path)[0] == 401, nobody.ask("GET", path))
check("wrong password", nobody.ask("POST", "/api/v1/auth/login", {"username": "ada", "password": "nope"})[0] == 401)
code, me = ada.ask("POST", "/api/v1/auth/login", {"username": "ada", "password": "Test-only-1"}, X_Forwarded_Proto="https")
check("sign in", code in (200, 201), (code, me))
check("cookies are hidden and https-only", len(ada.set) == 2 and all("HttpOnly" in v and "Secure" in v for v in ada.set), ada.set and [v.split(";")[1:] for v in ada.set])
check("who am I", ada.ask("GET", "/api/v1/auth/me")[1].get("name") == "Ada")

code, libs = ada.ask("GET", "/api/v1/libraries")
check("the names of the libraries", code == 200 and libs[0]["name"] == "Books" and nobody.ask("GET", "/api/v1/libraries")[0] == 401, (code, str(libs)[:200]))

# only the listed parts of BookOrbit are within reach
for method, path in (("GET", "/api/v1/users"), ("DELETE", "/api/v1/books/1"), ("GET", "/api/v1/books/1/../../users"), ("GET", "/api/v1/books/files/1/download"),
                     ("GET", "/api/v1/books/1%2f..%2f..%2fusers"), ("POST", "/api/v1/users"), ("POST", "/api/v1/libraries"), ("GET", "/api/v1/libraries/1"), ("PATCH", "/api/v1/books/1/metadata"), ("GET", "/api/v1//users"), ("GET", "/api/docs")):
    code = ada.ask(method, path, {} if method != "GET" else None)[0]
    check("out of reach: %s %s" % (method, path), code in (404, 405, 501), code)
check("another site can't post", ada.ask("POST", "/api/v1/books/query", {}, Origin="https://elsewhere.example")[0] == 400)
check("http from outside is sent to https", ada.ask("GET", "/", X_Forwarded_Proto="http")[0] == 308)
check("no files beside the page", nobody.ask("GET", "/../srv/app/serve.py")[0] == 404 and nobody.ask("GET", "/%2e%2e/srv/app/serve.py")[0] == 404)
check("the page", b"Cozy Orbit" in nobody.ask("GET", "/")[1])

books = {b["title"]: b for b in ada.ask("POST", "/api/v1/books/query", {"sort": [], "pagination": {"page": 0, "size": 200}})[1]["items"]}
file = {t: next(f for f in b["files"] if f["format"] in ("epub", "cbz", "pdf")) for t, b in books.items() if t != "The Long Tide"}


def get(title, extra=""):
    return ada.ask("GET", "/api/orbit/files/%d?format=%s%s" % (file[title]["id"], file[title]["format"], extra))[1]


# books in a size a browser can open
plain, spoken = get("The Lantern Road"), get("The Spoken Forest")
check("a plain book is the file itself", len(plain) == file["The Lantern Road"]["sizeBytes"], len(plain))
z = zipfile.ZipFile(io.BytesIO(spoken))
opf = z.read("OEBPS/book.opf").decode()
check("narration is left out", file["The Spoken Forest"]["sizeBytes"] > 50e6 and len(spoken) < 1e6, len(spoken))
check("its text is all there", z.testzip() is None and sum(n.endswith(".xhtml") for n in z.namelist()) == 13 and z.namelist()[0] == "mimetype")
check("nothing points at the audio", not re.search(r"mp3|smil|media-overlay", opf) and opf.count("<itemref") == 12 and opf.count("<item ") == 14, opf.count("<item "))
big, small = get("Captain Gull 1"), get("Captain Gull 1", "&small=1")
for name, data, size in (("comic", big, (2000, 3000)), ("comic for a phone", small, None)):
    z = zipfile.ZipFile(io.BytesIO(data))
    check(name + " has its pages in order", z.namelist() == ["%05d.jpg" % i for i in range(1, 25)], z.namelist()[:3])
check("a phone's comic is much smaller", len(small) < len(big) / 2, (len(small), len(big)))
check("the second time it comes from the cache", get("Captain Gull 1", "&small=1") == small)
check("a PDF is the file itself", len(get("The Printed Sheets")) == file["The Printed Sheets"]["sizeBytes"])
check("the cache asks BookOrbit first", nobody.ask("GET", "/api/orbit/files/%d?format=cbz&small=1" % file["Captain Gull 1"]["id"])[0] == 401)
check("a book that isn't there", ada.ask("GET", "/api/orbit/files/999999?format=epub")[0] == 404)


# what a place does to BookOrbit
def offer(title, progress, seconds=600, **more):
    return ada.ask("POST", "/api/orbit/places/%d/%d" % (books[title]["id"], file[title]["id"]), {"progress": progress, "seconds": seconds, **more})[1].get("result")


def there(title):
    status = ada.ask("GET", "/api/v1/books/%d" % books[title]["id"])[1]["readStatus"]
    return ada.ask("GET", "/api/orbit/places/%d/%d" % (books[title]["id"], file[title]["id"]))[1], (status or {}).get("status")


NEW, NOW, PDF = "Murder at Low Tide", "The Lantern Sea", "The Printed Sheets"
if there(NEW)[0]["progress"] == 0:                      # once for each filling: what is read stays read
    check("a new book, only opened", offer(NEW, 0.10, 20) == "only just opened" and there(NEW)[1] in (None, "unread"), there(NEW))
    check("a new book, not far", offer(NEW, 0.015) == "only just opened")
    check("a new book, read", offer(NEW, 0.05, cfi="epubcfi(/6/2!/4/8/1:5)") == "sent" and there(NEW)[1] == "reading", there(NEW))
    check("the exact place is kept", there(NEW)[0]["cfi"] == "epubcfi(/6/2!/4/8/1:5)")
    check("never back", offer(NEW, 0.03) == "not further")
    check("a skip to the end finishes nothing", offer(NEW, 1.0, finish=False) == "sent" and there(NEW)[1] == "reading" and abs(there(NEW)[0]["progress"] - 0.97) < 0.001, there(NEW))
    check("read to the end", offer(NEW, 1.0, finish=True) == "sent" and there(NEW)[1] == "read", there(NEW))
    check("a finished book stays finished", offer(NEW, 0.4) == "finished there" and there(NEW)[1] == "read")
    check("a book under way", offer(NOW, 0.6) == "sent" and offer(NOW, 0.6) == "not further")
    check("a page of a PDF", offer(PDF, 0.25, page=5) == "sent" and there(PDF)[0]["page"] == 5, there(PDF))
check("a book marked read is left alone", offer("The Lantern Road", 0.5) == "finished there" and there("The Lantern Road")[1] == "read")
for junk in ({}, {"progress": "x"}, {"progress": 7}, {"progress": None}, []):
    got = ada.ask("POST", "/api/orbit/places/%d/%d" % (books[NOW]["id"], file[NOW]["id"]), junk)
    check("nonsense is turned away: %s" % junk, got[0] == 400 or got[1].get("result") == "not a place", got)
check("signing out ends it", ada.ask("POST", "/api/v1/auth/logout", {})[0] in (200, 201, 204) and ada.ask("GET", "/api/v1/auth/me")[0] == 401)
print("%d ok, %d failed" % (OK, BAD))
raise SystemExit(bool(BAD))
