# IQC Portal (Frontend + Backend)

Incoming Quality Control portal for Sugihara Grand Industries Sdn. Bhd.
Several people can use it at the same time. Everyone sees the same data, and each person has a login.

```
 Browser (frontend/)  <---- REST API (JSON over HTTP) ---->  Server (backend/)  --->  SQLite file
 React screens + store         /api/...                       login, roles, rules       backend/data/iqc.sqlite
```

Need to know what a folder or file is for? Read **docs/FOLDER_GUIDE.md**. API list: **docs/API.md**.

## Quick start (one terminal)
1. Unzip the project.
2. `npm run install:all` (installs the frontend packages; the backend has no packages to install).
3. Copy `backend/.env.example` to `backend/.env` and set `ADMIN_PASSWORD`.
4. `npm run dev` (starts backend and frontend together).
5. Open http://localhost:5173 and sign in as `admin`.

## Requirements
- Node.js **22.13 or newer** (the backend uses Node's built-in SQLite, so it needs no database install and no npm packages).

## Run it on your computer (development)

```bash
# 1) backend
cd backend
cp .env.example .env          # optional, defaults work
npm start                     # prints the first admin password the first time

# 2) frontend (second terminal)
cd frontend
npm install
npm run dev                   # opens http://localhost:5173 (calls to /api are forwarded to port 3001)
```
Log in as `admin` with the password shown in the backend console (or the one you put in `backend/.env`).
Then open Settings > Manage users to create accounts.

## Put it on your server (production)

```bash
cd frontend && npm install && npm run build      # makes frontend/dist
cd ../backend && cp .env.example .env            # set ADMIN_PASSWORD, PORT
npm start                                        # one process serves the website AND the API
```
Open `http://<server>:3001`. Use pm2 or a systemd service to keep it running, and put it behind https
(nginx or Caddy) before using it over the network, because passwords travel in the requests.
Back up the file `backend/data/iqc.sqlite` regularly (copy it while the server is stopped, or use Settings > Export backup).

## Moving your old data (from the single-browser version)
The first time someone logs in on a browser that still holds old portal data, anything the server does not have yet
is uploaded automatically once. You can also use Settings > Import backup with an old backup file.

## Tests
`npm test` in `backend/` runs 11 automatic checks of the API (login, roles, saving, deleting, sync).

## Roles
| Role | Can do |
|---|---|
| admin | everything, manage users, edit AQL tables, clear all data |
| manager | approves checksheets (and can also verify); cannot key in |
| executive | verifies checksheets after the inspector submits; cannot key in |
| inspector | enters receivings and keys in checksheets, edits the catalog, submits for verification |
| viewer | read only |

### Checksheet sign-off
`Inspector keys in and submits  ->  Executive verifies and signs  ->  Manager approves and signs`.
A reviewer can send a checksheet back to the inspector with a reason. Once approved it is locked (only an admin can reopen it).
Nobody can verify their own submission or approve what they verified (admin is exempt). The server enforces this,
not just the screens (`backend/src/workflow.js`). Existing databases are upgraded automatically the first time the backend starts.

## Checksheet formats and report tables
The three formats come from your `CHECKSHEET.xlsx`: Backing material FR-QM-016(a), Fibre FR-QM-016(b) and Child part FR-QM-016(c), all rev 5.
Pick the format when you add a part in Catalog. The layout, form number and starter checkpoints are in `frontend/src/data/formats.js`.

For reporting, the backend also keeps one readable table per format (`report_childpart`, `report_backing`, `report_fiber`) in the same SQLite file,
with a column for every field, a row per checksheet, and `_pieces` / `_dims` tables for each piece and measurement. Open `backend/data/iqc.sqlite` with any
SQLite viewer, or read them through `GET /api/reports/...`. They are a copy rebuilt from the saved inspections, so edit data in the portal, not in these tables.
See `backend/src/reports.js` to add a column.

## Good to know
- If two people edit the **same** receiving at the same moment, the last save wins.
- If the connection drops, changes wait in the browser and are sent when it is back (badge shows "Offline").
- Photos and signatures are stored inside the records, so the database grows with them.

## Catalog tools
- **Import from Excel / CSV** (Catalog toolbar): columns Supplier, Model, Part Number, Part Name, UOM, Format. Preview first; nothing saved until Import. A template CSV can be downloaded in the dialog.
- **Cards / List** switch (remembered per browser) and a **Needs setup** filter: parts still on the starter checksheet, or whose dimension limits are 0 to 0.

## Run both in one terminal

From the project folder (first time only: `npm run install:all`):

```bash
npm run dev
```

This starts the backend (http://localhost:3001, restarts when you edit a file) and the frontend (http://localhost:5173) together. Lines are labelled `[api]` and `[web]`. Press Ctrl+C once to stop both. Open http://localhost:5173. (`scripts/dev.mjs`, no extra packages.)
"# IQC-PORTAL" 
