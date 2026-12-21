"""Starts the desk (../desk: newspapers, podcasts, the online library, films, search inside the books) next to this server
and passes the calls of signed-in people on to it. Without it the page works all the same, just without those."""
import hashlib
import http.client
import os
import shutil
import subprocess
import threading
import time

from upstream import ask

PORT = int(os.environ.get("DESK_PORT", "8097"))
MAIN = os.environ.get("DESK_MAIN", "/srv/desk/orbit/desk/main.js")
HERE = bool(shutil.which("node")) and os.path.exists(MAIN)
known, lock = {}, threading.Lock()


def run():
    while True:
        started = time.time()
        subprocess.run(["node", "--max-old-space-size=450", MAIN], check=False)
        time.sleep(1 if time.time() - started > 60 else 10)


def start():
    if HERE:
        threading.Thread(target=run, daemon=True).start()


def person(who):
    """The number of whoever is signed in; BookOrbit is asked again after a minute."""
    key, now = hashlib.sha256(who.encode()).digest(), time.time()
    with lock:
        hit = known.get(key)
        if hit and hit[1] > now:
            return hit[0]
    me = str(int(ask(who, "auth/me")["id"]))
    with lock:
        for k in [k for k, v in known.items() if v[1] <= now]:
            del known[k]
        known[key] = (me, now + 60)
    return me


def forward(method, path, who, body=None, rng=None):
    """→ connection, response; the caller closes the connection."""
    head = {"X-User": person(who), "Cookie": who}
    if rng:
        head["Range"] = rng
    c = http.client.HTTPConnection("127.0.0.1", PORT, timeout=60)
    try:
        c.request(method, path, body, head)
        return c, c.getresponse()
    except BaseException:
        c.close()
        raise
