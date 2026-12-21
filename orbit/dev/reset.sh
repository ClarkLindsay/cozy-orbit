#!/bin/sh
# Builds the page and starts the throwaway BookOrbit from nothing. Then: python orbit/test/server.py, node orbit/test/page.mjs
set -e
cd "$(dirname "$0")/../.."
node build/orbit.js --quiet | tail -1
[ -d orbit/dev/books ] || python orbit/dev/make_books.py
docker compose -f orbit/dev/docker-compose.yml down -t 1 2>/dev/null
docker compose -f orbit/dev/docker-compose.yml up -d 2>/dev/null
python orbit/dev/fill.py
