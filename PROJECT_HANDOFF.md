# MCWP Project Handoff

## Where the project lives

- Local folder: `C:\Users\AugustinoNjowoka\OneDrive - Inqaba Biotechnical Industries (Pty) Ltd\Documents\Default Project`
- Opened in VS Code as **Default Project**.
- GitHub: https://github.com/Absober/MolecularLab-Calculator
- Permanent frontend link: https://absober.github.io/MolecularLab-Calculator/
  - This is frontend-only: the landing page, guide and support contacts work anywhere. Registration and sign-in are browser-local (no admin approval, no API calls); live calculations/reports need the backend running locally or hosted separately and show a friendly message on Pages instead of HTTP 405.
- Branch: `main`, tracking `origin/main`
- Initial commit: `41474488b8ed682c022d31440df1d5fec085cba5` — `Initial MCWP implementation`

## Local tooling paths

Portable toolchains were moved to drive `D:` because drive `C:` ran out of space. They are gitignored and are not part of the repository.

- Git: `D:\mcwp-tools-default-project\MinGit\cmd\git.exe`
- Python virtual environment: `.venv\Scripts\python.exe`
- Node: `D:\mcwp-tools-default-project\node\node.exe`
- npm: `D:\mcwp-tools-default-project\node\npm.cmd`
- uv: `D:\mcwp-tools-default-project\uvbin\uv.exe`

## Run locally

Backend (FastAPI on `http://localhost:8000`):

```powershell
& ".venv\Scripts\python.exe" -m uvicorn app.main:app --app-dir mcwp/backend --host 0.0.0.0 --port 8000
```

Frontend (Vite on `http://localhost:5173`):

```powershell
$env:Path = "D:\mcwp-tools-default-project\node;$env:Path"
Set-Location mcwp/frontend
& "D:\mcwp-tools-default-project\node\npm.cmd" run dev
```

Docker Compose (frontend on `http://localhost:8080`):

```powershell
docker compose up --build
```

## Demo users

- `admin@mcwp.local` / `Admin123!`
- `researcher@mcwp.local` / `Research123!`
- `manager@mcwp.local` / `Manager123!`

## Validation completed

- Backend tests: `22 passed`
- Frontend production build: passed
- Browser checks: login, dashboard, wizard, calculators, product DB, inventory, currency, reports, saved budgets
- PDF magic bytes: `%PDF-1.4`; Excel magic bytes: `PK\x03\x04`
- Docker build/compose config was not run because Docker is not installed on this machine.

## Data provenance reminders

- Seed prices are manually entered observations, **not verified Tanzanian supplier quotations**.
- The seeded rate `1 USD = 2600 TZS` is illustrative and `verified = false`.
- Sequencing platform profiles are illustrative/unverified; use caller-supplied verified throughput before trusting estimates.
- Missing or unverified manufacturer specifications are flagged in the UI and must be checked against current datasheets.
