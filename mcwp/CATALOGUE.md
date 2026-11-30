# MolecularLab master catalogue

The catalogue is organised as **workflow category → manufacturer → product → product specification**.

## What is seeded

- The original 20 verified baseline products are unchanged.
- `app/master_catalogue.py` holds a proposed coverage list: 25 workflow categories (12 top-level modules), 48 manufacturer-directory entries and 474 proposed product entries drawn from the supplied DNA/RNA, PCR, qPCR, electrophoresis, cleanup/cloning, NGS library, sequencing, QC, advanced-workflow and consumables lists.
- `app/catalogue_seed.py` adds those entries once, guarded by an `AuditLog` marker, and is idempotent.
- Library preparation kits, sequencing consumables/platforms and sequencing service charges are separate categories and must remain separate cost lines.

## Verification policy

Every proposed row has `verification_status = needs_verification` and **no** catalogue number, price, protocol, datasheet, sample capacity or supplier. Missing values are written into `ProductSpecification` rows as explicit “Not recorded / Not verified” statements rather than estimates. The UI shows an amber warning on the catalogue page and an “unverified” marker on each specification field.

Calculators and the recommendation endpoint use verified products only. Proposed entries are for browsing and procurement planning until a curator enters:

1. official commercial name and catalogue number;
2. pack size, reaction/preparation basis and sample capacity;
3. sample, instrument and workflow compatibility from the current datasheet;
4. protocol and datasheet source URLs with a verification date;
5. current supplier price and availability in USD or TZS.

Seed prices remain manually entered observations, not verified Tanzanian supplier quotations. The seeded `1 USD = 2600 TZS` rate is illustrative and `verified = false`.

## API

- `GET /api/categories` – hierarchy with `code`, `name`, `parent_code` and `sort_order`.
- `GET /api/products` – supports `q`, `category`, `category_code`, `category_id`, `manufacturer_id`, `nucleic_acid_type`, `sample_type`, `extraction_method`, `verification_status`, `product_type` and `workflow_code`.
- `GET /api/products/{id}` – includes components, prices and the full specification-field record.

## Static GitHub Pages snapshot

The deployed frontend cannot call the API, so it reads a generated JSON snapshot:

```powershell
& ".venv\Scripts\python.exe" mcwp/backend/scripts/export_static_catalogue.py
```

This seeds a throwaway in-memory database with the baseline plus proposed catalogue and writes `mcwp/frontend/src/data/masterCatalogue.json`. Re-run it after changing the seed data or adding verified supplier prices, then rebuild and deploy the frontend.
