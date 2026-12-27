# Warranty Asset System

An academic full-stack project for recording purchased assets, tracking warranty expiry and recording maintenance activity. This repository is a fork of the upstream Warranty-Asset-System project; see its history for provenance and contribution attribution. The repair branch adds local setup and validation improvements without deleting the original source, tracked configuration, or existing uploads.

## Implemented components

- React interface for registration, login, search, warranty status, asset CRUD and maintenance record submission.
- Express API with MongoDB/Mongoose models for users, products and maintenance.
- Date validation and warranty expiry calculated from purchase date and whole months, including month-end handling.
- bcrypt password hashing and expiring JWT authentication. Product and maintenance operations are scoped to the authenticated user.
- Optional invoice attachment, with size limits and PDF/PNG/JPEG header checks. Newly uploaded files are stored locally outside the repo and downloaded through an authenticated owner-checked route.
- Separate synthetic business-logic tests. This is not a production-grade vault and does not claim invoice encryption or full end-to-end deployment verification.

## Structure

| Location | Purpose |
| --- | --- |
| root React source files | Canonical frontend source (preserved from the fork) |
| controllers/, models/, routes/, middleware/, server.js | Canonical backend source |
| lib/ | Shared warranty validation and safe local attachment helpers |
| scripts/ | Generate CRA src/public and backend/src from a fixed allowlist of root source files |
| backend/package.json | Isolated backend dependencies |
| tests/ | Synthetic Node unit/controller tests |

Generated directories are ignored. Edit the canonical root files, not the generated copies. Existing historical uploads are not read or automatically migrated by the new local API.

## Run locally

Prerequisites: Node.js 20+, npm, and a local MongoDB instance on loopback (use a dedicated fictional database, never live records). The current frontend retains Create React App to avoid a larger framework migration.

1. From the repository root, install frontend dependencies:

   ~~~sh
   npm ci
   npm install --prefix backend
   ~~~

2. Start a local MongoDB service on 127.0.0.1:27017. Use a disposable database named warranty_demo. Do not copy or use the repository's existing configuration file; the new backend deliberately ignores it.

3. In a terminal at the repository root, set a newly generated local signing secret and start the API. POSIX shell:

   ~~~sh
   export WARRANTY_JWT_SECRET="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
   export WARRANTY_MONGO_URI="mongodb://127.0.0.1:27017/warranty_demo"
   npm start --prefix backend
   ~~~

   Windows PowerShell:

   ~~~powershell
   $env:WARRANTY_JWT_SECRET = node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"
   $env:WARRANTY_MONGO_URI = "mongodb://127.0.0.1:27017/warranty_demo"
   npm start --prefix backend
   ~~~

   The API binds to 127.0.0.1:5000. A different local database URL is accepted only if it stays on loopback. Restarting with a new signing secret invalidates old demo tokens.

4. In a second terminal, run npm start from the repository root. Open http://localhost:3000 and register a fictional account. Default frontend requests use the CRA same-origin proxy to the local API, not the old hosted service. Use synthetic products and optional dummy documents only.

The frontend structure is automatically generated on start/build/test. The backend launch generates its own source layout, without copying existing credentials or uploaded files.

## Verification

- npm run test:logic — dependency-free Node tests: date arithmetic, validation, ownership, attachment path/header rules, warranty status, and the maintenance controller with synthetic in-memory doubles.
- npm test -- --watchAll=false — React sign-in smoke test (requires installed frontend dependencies).
- npm run build — frontend build after dependency installation.
- For a local integration check, register two fictional accounts, add assets with each, verify isolated listings, create a maintenance record and download only your own synthetic invoice. No external database, hosting or real user data is needed.

The logic tests are designed to run without MongoDB. Full React build and live MongoDB integration must still be verified after the dependencies and a local database are available. Do not represent syntax checks or model doubles as an end-to-end test.

## Security and limitations

This is an educational local prototype, not ready for public deployment. Do not use actual invoices, credentials, or personal data. Login uses a browser-stored token; production use would require a hardened session design, abuse prevention, dependency/security review, upload scanning, persistence/backups, and deployment configuration. Existing tracked configuration and uploads remain untouched by request; rotate/revoke any credentials that may still be active and handle existing file-history cleanup separately with the repository owner's explicit approval.
