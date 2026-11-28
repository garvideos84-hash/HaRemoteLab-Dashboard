import os

import psycopg
from fastapi import FastAPI, HTTPException
from psycopg.conninfo import make_conninfo

app = FastAPI(
    title="HaRemoteLab Account API",
    version="0.1.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


def database_connection():
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not configured")
    return psycopg.connect(make_conninfo(database_url), connect_timeout=3)


@app.get("/health/live", include_in_schema=False)
def liveness():
    return {"status": "ok"}


@app.get("/health/ready", include_in_schema=False)
def readiness():
    try:
        with database_connection() as connection:
            connection.execute("SELECT 1")
    except Exception:
        raise HTTPException(status_code=503, detail="Service not ready") from None
    return {"status": "ok", "database": "ok"}
