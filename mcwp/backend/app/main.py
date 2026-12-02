from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .catalogue_seed import seed_extended_catalogue
from .config import settings
from .database import init_db, SessionLocal
from .seed import ensure_manufacturer_protocols, seed_database
from . import routers


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        seed_database(db)
        seed_extended_catalogue(db)
        ensure_manufacturer_protocols(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="MolecularLab Cost & Workflow Planner",
    version=settings.app_version,
    description="Manufacturer-specification-driven molecular biology cost and workflow calculator (TZS + USD).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ValueError)
def value_error_handler(request, exc):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


for router in routers.ALL_ROUTERS:
    app.include_router(router)


@app.get("/api/health")
def health():
    return {"status": "ok", "app": settings.app_name, "version": settings.app_version}
