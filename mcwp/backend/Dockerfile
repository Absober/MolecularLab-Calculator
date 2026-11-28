FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Non-root user + writable directory for the default SQLite database.
RUN groupadd --system mcwp \
    && useradd --system --gid mcwp --home-dir /app --no-create-home mcwp \
    && mkdir -p /app/data \
    && chown -R mcwp:mcwp /app

COPY app/ ./app/
COPY run.py pytest.ini ./

USER mcwp

ENV DATABASE_URL=sqlite:////app/data/mcwp.db \
    CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--app-dir", "/app", "--host", "0.0.0.0", "--port", "8000"]
