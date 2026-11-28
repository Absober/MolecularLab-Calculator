from .auth_routes import router as auth_router
from .catalog import router as catalog_router
from .calculations import router as calculations_router, costs_router
from .experiments import router as experiments_router
from .currency import router as currency_router
from .inventory import router as inventory_router
from .reports import router as reports_router

ALL_ROUTERS = [
    auth_router, catalog_router, calculations_router, costs_router, experiments_router,
    currency_router, inventory_router, reports_router,
]
