# MCWP — MolecularLab Cost & Workflow Planner

React + TypeScript + Vite frontend and Python FastAPI/SQLAlchemy backend for planning molecular-biology experiments and costs in USD and TZS. The app is driven by recorded manufacturer specifications and explicitly flags missing or unverified data.

## Permanent frontend link

The landing page and frontend shell are published with GitHub Pages at:

**https://absober.github.io/MolecularLab-Calculator/**

This is a **frontend-only** deployment. The landing page, overview, usage guide and support contacts work from any browser. Registration and sign-in also work immediately: accounts are created and authenticated locally in the browser (salted SHA-256 via Web Crypto, stored in `localStorage`), so no administrator approval and no backend API are needed. New users get the `researcher` role.

Live calculations, the shared kit database, inventory, saved budgets and PDF/Excel reports require the FastAPI backend to be running locally (or hosted separately). Those actions show a clear “needs the live backend” message on GitHub Pages instead of a `405 Not Allowed` HTML error. Static-mode accounts are browser-local; use the locally hosted app for accounts shared across a laboratory.

The deployment is automatic: pushes to `main` run `.github/workflows/deploy-pages.yml`.

## Read this first: data provenance

This is a planning aid, **not** a source of verified procurement or protocol data.

- **Seed prices are manually entered observations** of manufacturer list prices. They are **not verified Tanzanian supplier quotations**. Confirm availability, landed cost, taxes and lead time before preparing official budgets or placing orders.
- **The seeded exchange rate is illustrative and unverified:** `1 USD = 2600 TZS`, stored with `verified = false`. Verify it with the laboratory's bank or an authorised dealer. Saved budgets retain the rate that was used at the time.
- **Sequencing platform profiles are illustrative/unverified defaults** (Illumina, Oxford Nanopore, PacBio). Supply a verified, caller-provided `usable_throughput_reads` from the exact instrument/flow cell/run before relying on sequencing estimates. No universal per-sample sequencing price is assumed.
- **Missing manufacturer specifications must be verified.** When a protocol, reagent volume, pack capacity or throughput is absent or marked `needs_verification`, the app reports a warning/error. Do **not** substitute generic protocols or generic values; enter a verified manufacturer specification or select a verified protocol instead.

Change the demo secret key and demo passwords before any non-demo deployment.

## Demo users

Seeded on first startup when the database is empty.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@mcwp.local` | `Admin123!` |
| Researcher | `researcher@mcwp.local` | `Research123!` |
| Lab manager | `manager@mcwp.local` | `Manager123!` |

## Local setup

Commands below assume the repository root is this folder (the one containing `mcwp/`).

### Option A — portable tools already bundled here

A Python 3.12 virtual environment is in `.venv`, `uv` is in `.tools/uvbin`, and Node/npm are in `.tools/node` (Windows binaries). From PowerShell at the repository root:

```powershell
$env:VIRTUAL_ENV = "$PWD\.venv"
& .\.tools\uvbin\uv.exe pip install -r mcwp\backend\requirements.txt

$env:PATH = "$PWD\.tools\node;$env:PATH"
Push-Location mcwp\frontend
npm ci
Pop-Location
```

Run the backend from `mcwp/backend` (it imports `app` relative to that directory):

```powershell
Push-Location mcwp\backend
& ..\..\.venv\Scripts\python.exe run.py
```

### Option B — normal Python and Node

Requires Python 3.12+ and Node 22+ with npm. If you are not reusing the bundled `.venv`, create one:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r mcwp/backend/requirements.txt

cd mcwp/frontend
npm ci
```

### Backend commands

Run from `mcwp/backend`:

```bash
python run.py
# or
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Default local database: `sqlite:///./mcwp.db` (relative to the current directory). Tables and seed data are created automatically on first startup.

### Frontend commands

Run from `mcwp/frontend`:

```bash
npm run dev       # http://localhost:5173; proxies /api to http://localhost:8000
npm run build     # type-check + production build into dist/
npm run preview   # serve the built dist locally
```

Copy `.env.example` to `.env.local` if you need to override the API base URL (see below). The default empty value works with the dev proxy.

## Docker Compose

Requires Docker Compose v2 (the optional Postgres profile uses `depends_on.required: false`, available in Compose 2.20+). From the repository root:

```bash
# Default: SQLite in a named volume, frontend on 8080, backend on 8000
docker compose up --build

# Stop without deleting data
docker compose down

# Delete the named volumes as well (destructive)
docker compose down -v
```

- Frontend: <http://localhost:8080>
- Backend: <http://localhost:8000>
- API docs: <http://localhost:8000/docs>
- Health check: <http://localhost:8000/api/health> (also reachable through the frontend at <http://localhost:8080/api/health>)

The frontend image builds with an empty `VITE_API_URL`; nginx serves the SPA and proxies `/api/` to `http://backend:8000`, so browser CORS is not involved in the default setup.

### Optional PostgreSQL

Create a `.env` file at the repository root (Compose reads it for interpolation):

```dotenv
DATABASE_URL=postgresql+psycopg2://mcwp:mcwp@db:5432/mcwp
# Optional overrides:
# POSTGRES_USER=mcwp
# POSTGRES_PASSWORD=mcwp
# POSTGRES_DB=mcwp
```

Then start both the database and the app with the profile enabled:

```bash
docker compose --profile postgres up --build
```

The `db` service is inactive by default, so a normal `docker compose up` keeps using SQLite. Tables and seed data are still created on backend startup. PostgreSQL data lives in the `postgres-data` named volume; SQLite data lives in `backend-data` mounted at `/app/data`.

## Environment variables

Set backend variables in the shell or in `mcwp/backend/.env` (pydantic-settings reads `.env` from the backend working directory). Set frontend variables in `mcwp/frontend/.env.local`. Set Compose interpolation variables in the root `.env` file.

| Variable | Used by | Default / notes |
| --- | --- | --- |
| `DATABASE_URL` | Backend | Local: `sqlite:///./mcwp.db`. Docker: `sqlite:////app/data/mcwp.db`. Postgres example: `postgresql+psycopg2://mcwp:mcwp@db:5432/mcwp`. |
| `SECRET_KEY` | Backend | Demo value only; change for any real deployment. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | `720`. |
| `DEFAULT_EXCHANGE_RATE` | Backend | `2600.0` — illustrative/unverified. |
| `DEFAULT_CURRENCY` | Backend | `TZS`. |
| `CORS_ORIGINS` | Backend | Comma-separated browser origins. Defaults include `localhost:5173` and, in Docker, `localhost:8080`. Required only when the browser calls the backend directly. |
| `VITE_API_URL` | Frontend (build time) | **Actual variable name; `VITE_API_BASE_URL` is not used.** Empty = same-origin proxy; `http://localhost:8000` = direct backend origin. Do not append `/api` — `api.ts` already prefixes every request path with `/api`. |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Optional `db` service | `mcwp` / `mcwp` / `mcwp`. |

## API docs and health

- Swagger UI: <http://localhost:8000/docs>
- ReDoc: <http://localhost:8000/redoc>
- OpenAPI JSON: <http://localhost:8000/openapi.json>
- Health: <http://localhost:8000/api/health>

Swagger UI's OAuth2 token endpoint expects the demo email as the username and the matching password.

## Tests

From `mcwp/backend`:

```bash
python -m pytest -q
# Portable tools, from the repository root:
#   Push-Location mcwp\backend; & ..\..\.venv\Scripts\python.exe -m pytest -q; Pop-Location
```

From `mcwp/frontend`:

```bash
npm run build   # tsc -b && vite build; no separate JS test script is configured
```

## Project structure

```text
.
├── docker-compose.yml
├── README.md
├── .dockerignore
├── .gitignore
└── mcwp/
    ├── backend/
    │   ├── Dockerfile
    │   ├── .dockerignore
    │   ├── requirements.txt
    │   ├── run.py
    │   ├── pytest.ini
    │   ├── app/                 # config, database, models, seed, auth, routers, calculation, reports
    │   └── tests/               # API + calculation engine tests
    └── frontend/
        ├── Dockerfile
        ├── .dockerignore
        ├── nginx.conf           # SPA fallback + /api reverse proxy
        ├── .env.example
        ├── package.json
        ├── package-lock.json
        ├── vite.config.ts
        └── src/                 # React app, pages, components, lib/api.ts
```
