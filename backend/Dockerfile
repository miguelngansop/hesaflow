# API and worker share this image. The worker overrides the command.
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PIP_NO_CACHE_DIR=1
WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

RUN useradd --create-home app && mkdir storage && chown app:app storage
COPY app ./app
COPY migrations ./migrations
COPY alembic.ini .
USER app

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD \
    ["python", "-c", "import os, urllib.request as r; r.urlopen(f'http://127.0.0.1:{os.getenv(\"PORT\", \"8000\")}/health')"]

# Run `alembic upgrade head` before each release. FORWARDED_ALLOW_IPS must name the proxy
# in front of the API, or every visitor shares one address in the rate limits.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers"]
