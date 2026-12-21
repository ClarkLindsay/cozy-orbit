"""Checks the desk through the server, on the freshly filled throwaway BookOrbit (orbit/dev): python orbit/test/desk.py"""
import base64
import http.cookiejar
import json
import time
import urllib.error
import urllib.request

URL = "http://127.0.0.1:3998/api/"
good = bad = 0


def check(what, right, saw=""):
    global good, bad
    if right:
        good += 1
    else:
        bad += 1
        print("FAILED:", what, str(saw)[:400])


class Person:
    def __init__(self, name=None, password=None):
        self.open = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        if name:
            self.ask("v1/auth/login", {"username": name, "password": password})

    def ask(self, path, data=None, method=None, **head):
        req = urllib.request.Request(URL + path, json.dumps(data).encode() if data is not None else None, {"Content-Type": "application/json", **{k.replace("_", "-"): v for k, v in head.items()}}, method=method)
        try:
            with self.open.open(req, timeout=60) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers), e.read()

    def desk(self, ch, *args):
        status, _, body = self.ask("orbit/desk/" + ch, list(args))
        if status != 200:
            return {"status": status}
        lines = [json.loads(x) for x in body.splitlines() if x]
        return {**lines[-1], "events": [x for x in lines if "event" in x]}


def b64(s):
    return base64.urlsafe_b64encode(s.encode()).decode().rstrip("=")


nobody, ada = Person(), Person("ada", "Test-only-1")
for _ in range(20):
    if ada.desk("feeds:readState").get("result") is not None:
        break
    time.sleep(1)
check("health tells of it", json.loads(nobody.ask("orbit/health")[2]) == {"ok": True, "desk": True})
check("not without a sign-in", nobody.desk("feeds:list") == {"status": 401} and nobody.ask("orbit/media/img/" + b64("http://site.test/bell.jpg"))[0] == 401)
check("only what is meant for it", ada.desk("app:quit") == {"status": 404} and "unknown" in ada.desk("mediathek:pickFolder").get("error", "") and "unknown" in ada.desk("podcasts:importOpml").get("error", ""))
check("not from another site", ada.ask("orbit/desk/feeds:list", [], Origin="http://evil.example")[0] == 400)

r = ada.desk("feeds:list")["result"]
check("the papers", len(r["feeds"]) > 50 and any(f.get("lang") == "en" for f in r["feeds"]))
r = ada.desk("feeds:check", "http://site.test/feed.xml")
check("a paper of one's own is looked at", r["result"].get("ok") and r["result"]["itemCount"] == 3, r)
own = ada.desk("feeds:add", "http://site.test/feed.xml", "welt", "en")["result"]
r = ada.desk("feeds:fetch", own["id"])
items = r["result"]["items"]
check("its articles, newest first", [i["title"] for i in items][0] == "The harbor bell rings" and r["events"], r)
art = ada.desk("feeds:article", items[0]["link"], own["id"])["result"]
check("an article's text", "lamp" in art["textContent"] and "/api/orbit/media/img/" in art["content"], art)
check("without its code", "stolen" not in json.dumps(art) and "onclick" not in art["content"], art["content"][-300:])
ada.desk("feeds:markRead", own["id"], items[0]["id"])
check("read is remembered", items[0]["id"] in ada.desk("feeds:readState")["result"]["read"])

pic = art["content"].split("/api/orbit/media/")[1].split('"')[0]
status, head, body = ada.ask("orbit/media/" + pic)
check("a picture", status == 200 and head["Content-Type"] == "image/jpeg" and body[:2] == b"\xff\xd8", (status, head))
status, head, body = ada.ask("orbit/media/img/" + b64("http://site.test/drawing.svg"))
check("a drawing can't run anything", "sandbox" in head.get("Content-Security-Policy", ""), head)
for name, inside in {"this computer": "http://127.0.0.1:8097/", "BookOrbit": "http://bookorbit:3000/api/v1/health", "the host": "http://host.docker.internal:3999/", "a router": "http://192.168.0.1/",
                     "written as a number": "http://2130706433:8097/", "IPv6": "http://[::1]:8097/", "in IPv6 clothes": "http://[::ffff:127.0.0.1]:8097/", "a cloud's own": "http://169.254.169.254/latest/meta-data/"}.items():
    status = ada.ask("orbit/media/img/" + b64(inside))[0]
    r = ada.desk("catalog:readUrl", inside, {})
    f = ada.desk("feeds:check", inside)
    check("not into the home network: " + name, status == 502 and r.get("error") and not f["result"]["ok"], (status, r, f))
check("films only from known hosts", ada.ask("orbit/media/proxy/%s/x.mp4" % b64("http://site.test/one.mp3"))[0] == 403)

r = ada.desk("podcasts:subscribe", "http://site.test/talk.xml", {})
check("a podcast", r["result"]["title"] == "Harbor Talk", r)
r = ada.desk("podcasts:episodes", "http://site.test/talk.xml")["result"]["episodes"]
check("its episode", r[0]["title"] == "Episode one", r)
ada.desk("podcasts:setPosition", r[0]["id"], 31, False)
check("where it stopped", ada.desk("podcasts:positions")["result"][r[0]["id"]]["seconds"] == 31)
r = ada.desk("podcasts:import", '<opml><body><outline type="rss" text="Again" xmlUrl="http://site.test/talk.xml"/><outline type="rss" text="Other" xmlUrl="http://site.test/talk.xml?2"/></body></opml>')
check("podcasts from a file", r["result"] == {"total": 2, "added": 1}, r)

r = ada.desk("catalog:readUrl", "http://site.test/story.html", {})
check("a web page as a book", "lamp" in r["result"]["html"] and "stolen" not in r["result"]["html"], r)
r = ada.desk("catalog:sources")["result"]
check("the online libraries", len(r) > 5 and all(s["id"] != "opds" for s in r))
item = {"id": "web:1", "source": "web", "title": "The Harbor Bell", "author": "Sol Reed", "formats": [], "readOnlineUrl": "http://site.test/story.html", "meta": {"url": "http://site.test/story.html"}}
r = ada.desk("catalog:toEpub", item)
made = r.get("result", {}).get("bookId")
check("a web page goes into BookOrbit", made and r["events"][-1]["payload"].get("bookId") == made, r)
check("the book is there", made and ada.ask("v1/books/" + made[2:])[0] == 200)

r = ada.desk("fulltext:start")["result"]
for _ in range(60):
    r = ada.desk("fulltext:status")["result"]
    if not r["running"] and not r["waiting"]:
        break
    time.sleep(1)
check("every book is read once", r["done"] == r["total"] and r["total"] >= 14 and not r["errors"], r)
r = ada.desk("fulltext:search", {"q": "lamp river"})["result"]
check("words are found", r["totalBooks"] >= 12 and "lamp" in json.dumps(r["books"][0]["items"][0]["snippet"]).lower(), r["totalBooks"])
hit = next(b for b in r["books"] if b["kind"] == "flow")
place = ada.desk("fulltext:place", {"id": hit["id"], "u": hit["items"][0]["u"], "q": "lamp river"})["result"]
check("and where they stand", place["cfi"].startswith("epubcfi(/6/") and ":" in place["cfi"], place)
one = hit["id"]
check("narrowed down", [b["id"] for b in ada.desk("fulltext:search", {"q": "lamp", "only": [one]})["result"]["books"]] == [one])

status, _, _ = ada.ask("v1/users", {"username": "bob", "name": "Bob", "email": "bob@example.com", "password": "Test-only-2"})
check("a second reader can't be made from here", status == 404)

tide = next(b for b in json.loads(ada.ask("v1/books/query", {"sort": [], "pagination": {"page": 0, "size": 50}})[2])["items"] if b["title"] == "The Long Tide")
m = json.loads(ada.ask("v1/audiobooks/%d/manifest" % tide["id"])[2])
check("an audiobook's parts", len(m["assets"]) == 2 and abs(m["totalDurationMs"] - 120000) < 3000, m)
status, head, body = ada.ask("v1/audiobooks/%d/assets/%s/content" % (tide["id"], m["assets"][0]["assetId"]), Range="bytes=0-99")
check("its sound, piece by piece", status == 206 and len(body) == 100, (status, head))
print(good, "ok,", bad, "failed")
raise SystemExit(bad > 0)
