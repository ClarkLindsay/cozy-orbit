# The BookOrbit edition: the page, built here, and the small server for it. Build it from the top folder:
#   docker build -f orbit/Dockerfile -t cozy-orbit .
FROM node:22-slim AS page
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN node build/orbit.js

FROM python:3.12-slim
RUN pip install --no-cache-dir --disable-pip-version-check pillow==12.0.0 && mkdir /cache && chown 65534:65534 /cache
COPY orbit/server /srv/app
COPY --from=page /src/dist/orbit /site
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
USER 65534:65534
VOLUME /cache
EXPOSE 8098
HEALTHCHECK --interval=60s --timeout=10s --start-period=60s --start-interval=3s CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8098/api/orbit/health', timeout=5)"]
CMD ["python", "/srv/app/serve.py"]
