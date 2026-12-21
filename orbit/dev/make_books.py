"""Makes made-up books for the throwaway BookOrbit in orbit/dev/books (needs Pillow)."""
import io
import random
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).parent / "books"
WORDS = "lamp river cedar quiet window letter harbor stone garden morning winter road paper bell amber field".split()
BOOKS = [("The Lantern Road", "Mara Quill", ["Fantasy"], "Lantern", 1), ("The Lantern Sea", "Mara Quill", ["Fantasy"], "Lantern", 2),
         ("The Lantern Keep", "Mara Quill", ["Fantasy", "Young Adult"], "Lantern", 3), ("Orbit of Glass", "Ivo Tarn", ["Science Fiction"], None, 0),
         ("Nine Quiet Moons", "Ivo Tarn", ["Science Fiction"], None, 0), ("A Short History of Bells", "June Alder", ["Nonfiction", "History"], None, 0),
         ("The Cellar Door", "Odd Finch", ["Horror"], None, 0), ("Murder at Low Tide", "Pia Wren", ["Mystery"], None, 0),
         ("Letters from Harbor Street", "Sol Reed", ["Classics"], None, 0), ("The Baker's Ledger", "Sol Reed", ["Historical Fiction"], None, 0),
         ("Otter Learns to Swim", "Bo Lark", ["Childrens"], None, 0), ("Notes Without a Shelf", "Ada Moss", [], None, 0)]


def picture(text, size=(600, 900), kind="JPEG", noise=False):
    r = random.Random(text)
    im = Image.effect_noise(size, 90).convert("RGB") if noise else Image.new("RGB", size, tuple(r.randrange(40, 190) for _ in range(3)))
    d = ImageDraw.Draw(im)
    d.rectangle([30, 30, size[0] - 30, 330], fill=(245, 238, 225))
    d.text((60, 120), text, fill=(30, 25, 20), font_size=size[0] // 14)
    out = io.BytesIO()
    im.save(out, kind, quality=93)
    return out.getvalue()


def epub(title, author, tags, series, nr, chapters=12, audio=0):
    r, out = random.Random(title), io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("mimetype", "application/epub+zip", zipfile.ZIP_STORED)
        z.writestr("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
                   '<rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
        items = "".join('<item id="c%d" href="c%d.xhtml" media-type="application/xhtml+xml"%s/>' % (i, i, ' media-overlay="s%d"' % i if audio else "") for i in range(chapters))
        if audio:
            items += "".join('<item id="s%d" href="s%d.smil" media-type="application/smil+xml"/><item id="a%d" href="a%d.mp3" media-type="audio/mpeg"/>' % (i, i, i, i) for i in range(chapters))
        meta = "".join("<dc:subject>%s</dc:subject>" % t for t in tags)
        if series:
            meta += '<meta name="calibre:series" content="%s"/><meta name="calibre:series_index" content="%d"/>' % (series, nr)
        z.writestr("OEBPS/book.opf", '<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="i">'
                   '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="i">test-%s</dc:identifier><dc:title>%s</dc:title><dc:creator>%s</dc:creator>'
                   '<dc:language>en</dc:language><meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>%s<meta name="cover" content="cov"/></metadata><manifest>'
                   '<item id="cov" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>%s'
                   '</manifest><spine>%s</spine></package>' % (title.replace(" ", "-"), title, author, meta, items, "".join('<itemref idref="c%d"/>' % i for i in range(chapters))))
        head = '<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>t</title></head><body>'
        z.writestr("OEBPS/nav.xhtml", head + '<nav epub:type="toc"><ol>%s</ol></nav></body></html>' % "".join('<li><a href="c%d.xhtml">Chapter %d</a></li>' % (i, i + 1) for i in range(chapters)))
        z.writestr("OEBPS/cover.jpg", picture(title))
        for i in range(chapters):
            text = "".join("<p id=\"p%d\">%s.</p>" % (n, " ".join(r.choice(WORDS) for _ in range(70)).capitalize()) for n in range(30))
            z.writestr("OEBPS/c%d.xhtml" % i, head + "<h1>Chapter %d</h1>%s</body></html>" % (i + 1, text))
            if audio:
                z.writestr("OEBPS/s%d.smil" % i, "<smil/>")
                z.writestr("OEBPS/a%d.mp3" % i, r.randbytes(audio), zipfile.ZIP_STORED)
    return out.getvalue()


def silence(album, artist, track, seconds=60):
    def frame(kind, text):
        body = b"\x00" + text.encode()
        return kind + len(body).to_bytes(4, "big") + b"\0\0" + body
    tags = b"".join(frame(k, t) for k, t in ((b"TIT2", "Part %d" % track), (b"TALB", album), (b"TPE1", artist), (b"TRCK", str(track))))
    size = bytes((len(tags) >> s) & 127 for s in (21, 14, 7, 0))
    return b"ID3\x03\0\0" + size + tags + (b"\xff\xfb\x90\xc4" + bytes(413)) * (seconds * 44100 // 1152)


def main():
    def put(folder, name, data):
        (OUT / folder).mkdir(parents=True, exist_ok=True)
        (OUT / folder / name).write_bytes(data)
    for title, author, *rest in BOOKS:
        put(title, "%s - %s.epub" % (title, author), epub(title, author, *rest))
    put("The Spoken Forest", "The Spoken Forest - Mara Quill.epub", epub("The Spoken Forest", "Mara Quill", ["Fantasy"], None, 0, audio=5_000_000))
    pages = io.BytesIO()
    with zipfile.ZipFile(pages, "w") as z:
        for i in range(24):
            z.writestr("%03d.jpg" % i, picture("Captain Gull, page %d" % (i + 1), (2000, 3000), noise=True))
    put("Captain Gull", "Captain Gull 1.cbz", pages.getvalue())
    sheets = [Image.open(io.BytesIO(picture("Sheet %d" % (i + 1), (800, 1100)))) for i in range(20)]
    pdf = io.BytesIO()
    sheets[0].save(pdf, "PDF", save_all=True, append_images=sheets[1:], title="The Printed Sheets", author="June Alder")
    put("The Printed Sheets", "The Printed Sheets - June Alder.pdf", pdf.getvalue())
    for i in (1, 2):                                    # an audiobook in two parts: a minute of silence each
        put("The Long Tide", "%02d Part %d.mp3" % (i, i), silence("The Long Tide", "Sol Reed", i))
    site = OUT.parent / "site"
    site.mkdir(exist_ok=True)
    story = " ".join("The %s by the %s was %s again." % (a, b, c) for a in WORDS for b in WORDS[:5] for c in ("quiet", "bright"))
    (site / "story.html").write_text('<html><head><title>The harbor bell rings</title></head><body><nav><a href="/">Home</a></nav><article><h1>The harbor bell rings</h1><p>%s</p><p>%s</p>'
                                     '<img src="/bell.jpg"><script>window.top.stolen = 1</script><p onclick="window.top.stolen = 1">Done.</p></article></body></html>' % (story, story))
    (site / "feed.xml").write_text('<?xml version="1.0"?><rss version="2.0"><channel><title>The Harbor Post</title><link>http://site.test/</link><description>News</description><language>en</language>'
                                   + "".join('<item><title>%s</title><link>http://site.test/story.html?%d</link><guid>%d</guid><pubDate>Mon, 21 Dec 2026 %02d:00:00 GMT</pubDate><description>A short look at the harbor.</description></item>'
                                             % (t, i, i, 9 - i) for i, t in enumerate(("The harbor bell rings", "A quiet winter", "The lamp on the pier"))) + "</channel></rss>")
    (site / "talk.xml").write_text('<?xml version="1.0"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel><title>Harbor Talk</title><link>http://site.test/</link><description>Talk</description>'
                                   '<item><title>Episode one</title><guid>e1</guid><enclosure url="http://site.test/one.mp3" type="audio/mpeg" length="1"/><itunes:duration>60</itunes:duration></item></channel></rss>')
    (site / "bell.jpg").write_bytes(picture("A bell"))
    (site / "drawing.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    (site / "one.mp3").write_bytes(silence("Episode one", "Harbor Talk", 1))
    print(len(list(OUT.rglob("*.*"))), "books in", OUT)


main()
