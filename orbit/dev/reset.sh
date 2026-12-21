#!/bin/sh
# Builds the page and starts the throwaway BookOrbit from nothing. Then: python orbit/test/server.py, node orbit/test/page.mjs
set -e
cd "$(dirname "$0")/../.."
node build/orbit.js --quiet | tail -1
node orbit/desk/pack.js
[ -d "orbit/dev/books/The Long Tide" ] || docker run --rm --user 0 --entrypoint python -v "/$PWD/orbit/dev:/dev-books" cozy-orbit /dev-books/make_books.py
docker compose -f orbit/dev/docker-compose.yml down -t 1 2>/dev/null
# the book that orbit/test/desk.py adds
rm -f "orbit/dev/books/Sol Reed/The harbor bell rings/The harbor bell rings.epub"
docker compose -f orbit/dev/docker-compose.yml up -d --build --quiet-pull >/dev/null 2>&1
python orbit/dev/fill.py
