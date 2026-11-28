"""Run the MCWP backend locally.

Usage:
    python run.py
    uvicorn app.main:app --reload --port 8000
"""
import uvicorn

from app.config import settings

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        app_dir=".",
        log_level="info",
    )
