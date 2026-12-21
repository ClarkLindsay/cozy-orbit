"""Books in a size a browser can open. An EPUB loses its narration audio; for a phone, big pictures get smaller. A comic
becomes a CBZ of the pages BookOrbit shows, so CBR and CB7 open too, and its page numbers are BookOrbit's. A finished copy
is kept in CACHE until it's full. Text and its order never change, so a place in the copy is the same one in the book."""
import hashlib
import io
import os
import re
import threading
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

from upstream import API, Refused, ask, connect

CACHE, LIMIT = Path(os.environ.get("CACHE_DIR", "/cache")), int(os.environ.get("CACHE_MB", "2000")) * 1_000_000
AUDIO = (".m4a", ".mp3", ".mp4", ".m4b", ".aac", ".ogg", ".opus", ".wav", ".m4v", ".webm", ".smil")
COMICS = ("cbz", "cbr", "cb7", "cbx")
VERSION, HEAVY, PAGE = 1, 50_000_000, 1600              # over HEAVY bytes, a phone gets pages at most PAGE tall
BUSY, LOCKS, ONE = threading.Semaphore(2), {}, threading.Lock()


class Remote(io.RawIOBase):
    """A file in BookOrbit that is read piece by piece, so audio that's left out is never fetched."""
    def __init__(self, who, file):
        self.who, self.path, self.at, self.c = who, API + "books/files/%d/serve" % file, 0, connect(60)
        r = self.get(0, 0)
        self.size, self.tag = int(r.getheader("Content-Range").rpartition("/")[2]), r.getheader("ETag") or ""
        self.changed = r.getheader("Last-Modified") or ""
        r.read()

    def get(self, a, b):
        self.c.request("GET", self.path, headers={"Cookie": self.who, "Range": "bytes=%d-%d" % (a, b)})
        r = self.c.getresponse()
        if r.status != 206:
            self.c.close()
            raise Refused(r.status if r.status >= 400 else 502)
        return r

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, to, whence=0):
        self.at = to + (0, self.at, self.size)[whence]
        return self.at

    def readinto(self, into):
        end = min(self.at + len(into), self.size)
        if self.at >= end:
            return 0
        data = self.get(self.at, end - 1).read()
        into[:len(data)] = data
        self.at += len(data)
        return len(data)

    def close(self):
        self.c.close()
        super().close()


def smaller(data):
    """A page in a phone's size, when that saves anything."""
    try:
        img = Image.open(io.BytesIO(data))
        box, out = (PAGE * 3 // 2 if img.width > img.height else PAGE, PAGE), io.BytesIO()    # a spread is twice as wide
        profile = img.info.get("icc_profile")
        img.draft(img.mode, box)
        img.thumbnail(box)
        if img.mode not in ("RGB", "L"):
            img, profile = img.convert("RGB"), None
        img.save(out, "JPEG", quality=72, icc_profile=profile)
        return out.getvalue() if out.tell() < len(data) else data
    except Exception:
        return data                                     # a picture it can't read stays as it is


def without_audio(opf):
    gone = "|".join(re.escape(a) for a in AUDIO)
    opf = re.sub(r"<(?:\w+:)?item\b[^>]*\bhref=[\"'][^\"']*(?:%s)[\"'][^>]*?(?:/>|>\s*</(?:\w+:)?item>)" % gone, "", opf, flags=re.I)
    return re.sub(r"\smedia-overlay=[\"'][^\"']*[\"']", "", opf)


def epub(remote, small, out):
    """Writes the lighter EPUB. False when there is nothing to leave out."""
    with zipfile.ZipFile(io.BufferedReader(remote, 1 << 18)) as z:
        keep = [i for i in z.infolist() if not i.is_dir() and not i.filename.lower().endswith(AUDIO)]
        heard = any(i.filename.lower().endswith(AUDIO) for i in z.infolist())
        shrink = small and sum(i.compress_size for i in keep) > HEAVY
        if not heard and not shrink:
            return False
        with zipfile.ZipFile(out, "w") as w:
            for i in keep:
                low, data = i.filename.lower(), z.read(i)
                if heard and low.endswith(".opf"):
                    data = without_audio(data.decode("utf-8-sig")).encode()
                if shrink and low.endswith((".jpg", ".jpeg")) and len(data) > 150_000:
                    data = smaller(data)
                w.writestr(zipfile.ZipInfo(i.filename, (2000, 1, 1, 0, 0, 0)), data, i.compress_type if low != "mimetype" else zipfile.ZIP_STORED)
    return True


def comic(who, file, small, out):
    count = ask(who, "cbz/files/%d/pages" % file)["pageCount"]
    local = threading.local()

    def page(n):
        for last in (False, True):
            c = local.c = getattr(local, "c", None) or connect(60)
            try:
                c.request("GET", API + "cbz/files/%d/pages/%d" % (file, n), headers={"Cookie": who})
                r = c.getresponse()
                data = r.read()
                break
            except OSError:
                c.close()
                local.c = None
                if last:
                    raise
        if r.status != 200:
            raise Refused(r.status)
        kind = (r.getheader("Content-Type") or "").partition(";")[0].rpartition("/")[2]
        less = smaller(data) if small and len(data) > 150_000 else data
        return less, "jpg" if less is not data or kind == "jpeg" else kind

    with zipfile.ZipFile(out, "w") as w, ThreadPoolExecutor(3) as pool:
        for start in range(0, count, 12):               # a few at a time, to keep memory in check
            for n, (data, kind) in enumerate(pool.map(page, range(start, min(start + 12, count))), start):
                w.writestr("%05d.%s" % (n + 1, kind), data)
    return True


def tidy(but):
    """Makes room: what was opened longest ago goes first."""
    have = sorted(((p.stat().st_mtime, p.stat().st_size, p) for p in CACHE.glob("*.book")), reverse=True)
    total = 0
    for _, size, p in have:
        total += size
        if total > LIMIT and p != but:
            p.unlink(missing_ok=True)


def lighter(who, file, kind, small):
    """The path of a copy to send, or None when the book itself will do. Refused when BookOrbit won't let them have it."""
    if kind not in COMICS and kind != "epub":
        return None
    remote = Remote(who, file)                          # asks BookOrbit every time, so access taken away there counts here
    try:
        stamp = "%s %s %s %s %s" % (VERSION, remote.tag, remote.changed, remote.size, bool(small))
        out = CACHE / ("%d-%s.book" % (file, hashlib.sha256(stamp.encode()).hexdigest()[:20]))
        with ONE:
            lock = LOCKS.setdefault(out.name, threading.Lock())
        with lock:
            if out.exists():
                out.touch()
                return out if out.stat().st_size else None
            new = out.with_suffix(".new")
            with BUSY:
                try:
                    made = comic(who, file, small, new) if kind in COMICS else epub(remote, small, new)
                    if not made:
                        new.write_bytes(b"")            # remembered: nothing to do for this one
                    new.replace(out)
                finally:
                    new.unlink(missing_ok=True)
                tidy(out)
            return out if made else None
    finally:
        remote.close()
