"""Sets up the throwaway BookOrbit (docker-compose.yml here): an administrator, a second reader, and the made-up books."""
import http.cookiejar
import json
import time
import urllib.error
import urllib.request

URL, TOKEN = "http://127.0.0.1:3999/api/v1/", "only-for-the-throwaway-test-copy"
ADA = {"username": "ada", "name": "Ada", "email": "ada@example.com", "password": "Test-only-1"}
OPEN = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))


def ask(path, data=None, method=None, **head):
    req = urllib.request.Request(URL + path, json.dumps(data).encode() if data is not None else None, {"Content-Type": "application/json", **head}, method=method)
    with OPEN.open(req, timeout=30) as r:
        body = r.read()
    return json.loads(body) if body else None


for _ in range(60):
    try:
        ask("health")
        break
    except OSError:
        time.sleep(1)
if ask("auth/setup-status").get("needsSetup", True):
    try:
        ask("auth/setup", ADA, **{"X-Setup-Token": TOKEN})
    except urllib.error.HTTPError as e:
        print("setup:", e.code, e.read()[:200])
ask("auth/login", {"username": ADA["username"], "password": ADA["password"]})
if not ask("libraries"):
    ask("libraries", {"name": "Books", "icon": "book", "folders": ["/books"]})
have = 0
for _ in range(60):
    have = ask("books/query", {"sort": [], "pagination": {"page": 0, "size": 50}})
    if have["total"] >= 15 and all(b["title"] for b in have["items"]):
        break
    time.sleep(1)
ids = {b["title"]: b["id"] for b in have["items"]}
for title, status in (("The Lantern Road", "read"), ("The Lantern Sea", "reading"), ("The Lantern Keep", "want_to_read"), ("Orbit of Glass", "want_to_read"), ("The Cellar Door", "abandoned"), ("Nine Quiet Moons", "on_hold")):
    ask("books/%d/status" % ids[title], {"status": status}, "PATCH")
print(have["total"], "books:", ", ".join(sorted(ids)))
