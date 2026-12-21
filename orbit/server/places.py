"""Exchanges reading places with BookOrbit. BookOrbit marks a book Reading early on, and Read at the percentage its
library says, and may pass that on to other services, so a place sent there has to look like reading (see offer)."""
import threading
from datetime import datetime

from upstream import Refused, ask

STARTED, SECONDS = 2, 180                               # a book you haven't started: this far, after this much reading
LOCKS, ONE = {}, threading.Lock()


def when(row):
    t = row.get("textUpdatedAt") or row.get("updatedAt")
    return int(datetime.fromisoformat(t.replace("Z", "+00:00")).timestamp() * 1000) if t else 0


def place(who, file):
    """Where BookOrbit has you in this file. page counts from 1."""
    row = ask(who, "books/files/%d/progress" % file) or {}
    return {"progress": (row.get("percentage") or 0) / 100, "at": when(row), "cfi": row.get("cfi"), "page": row.get("pageNumber")}


def finished_at(who, library):
    """The percentage from which BookOrbit calls a book of this library read."""
    try:
        return min(100, max(50, float((ask(who, "libraries/%d" % library) or {}).get("markAsFinishedPercentComplete"))))
    except (Refused, TypeError, ValueError):
        return 90                                       # the lowest a library can say


def offer(who, book, file, d):
    """Sends a place to BookOrbit when it's one you read to. Says what became of it."""
    percent, seconds = float(d["progress"]) * 100, float(d.get("seconds") or 0)
    if not 0 <= percent <= 100:
        return "not a place"
    cfi, page = d.get("cfi"), d.get("page")
    cfi = cfi if isinstance(cfi, str) and cfi.startswith("epubcfi(") and len(cfi) <= 2000 else None
    page = page if type(page) is int and 0 < page < 100000 else None
    with ONE:
        lock = LOCKS.setdefault(file, threading.Lock())
    with lock:
        now = place(who, file)["progress"] * 100
        here = ask(who, "books/%d" % book)
        status, end = (here.get("readStatus") or {}).get("status"), finished_at(who, here.get("libraryId"))
        if status in ("read", "skimmed") or now >= end:
            return "finished there"                     # never starts a second read
        if percent <= now + 0.05:
            return "not further"                        # never takes you back
        if (status not in ("reading", "rereading") or now < 1) and (percent < STARTED or seconds < SECONDS):
            return "only just opened"
        if percent >= end - 0.5 and d.get("finish") is not True:
            percent, cfi, page = end - 1, None, None    # skipped to the end: not finished
            if percent <= now + 0.05:
                return "not further"
        ask(who, "books/files/%d/progress" % file, {"source": "text", "percentage": round(percent, 2), "cfi": cfi, "pageNumber": page})
        return "sent"
