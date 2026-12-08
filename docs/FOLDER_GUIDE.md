# Folder Guide (start here)

Every code file starts with a comment block saying what it is for. This page explains the folders.

## The two halves

```
iqc-portal/
  frontend/   what runs in the browser: screens, buttons, the printed checksheet
  backend/    what runs on the server: logins, saving data in the database, the REST API
  docs/       this guide and the API list
```
**REST API = the middleware between them.** The frontend never touches the database; it only sends
requests such as `PUT /api/inspections/abc` and the backend decides if the person is allowed and saves it.

How one save travels:
`screen -> store (useStore.js) -> api/sync.js -> api/client.js -> /api/... -> routes/data.js -> db.js -> SQLite`

## Top level
| File | What it is for |
|---|---|
| `README.md` | How to run and deploy |
| `package.json` | Shortcut commands (`npm run build`, `npm start`, `npm test`) |
| `docs/API.md` | List of every API address |

## backend/ (Node.js, no extra packages)
| File | What it is for |
|---|---|
| `server.js` | Starts the server |
| `.env.example` | Settings you can copy to `.env` (port, admin password, database file) |
| `src/config.js` | Reads the settings |
| `src/app.js` | Builds the server: checks login and role on every request, runs the route, sends the answer |
| `src/http.js` | Small router, JSON reading, serves the built website |
| `src/auth.js` | Password hashing and login tokens |
| `src/db.js` | The SQLite database: tables and read/write helpers |
| `src/routes/auth.js` | Login, who am I, change password |
| `src/routes/users.js` | Add users, roles, switch on/off, reset password, delete (admin) |
| `src/routes/data.js` | Inspections, suppliers/catalog and the AQL setting |
| `src/reports.js` | One SQLite table per checksheet format (`report_childpart`, `report_backing`, `report_fiber`) with a real column for every field, plus `_pieces` and `_dims` tables. Rebuilt at start-up and after every save. New columns are added automatically |
| `src/aql.js` | Server copy of the AQL sample-size maths, used to fill the report tables |
| `src/routes/reports.js` | Read-only API for the report tables |
| `src/workflow.js` | The approval rules: who may submit, verify, approve or return a checksheet (checked on every save) |
| `src/routes/sync.js` | "What changed since N?" for keeping browsers up to date |
| `test/api.test.js` | Automatic checks of the API |
| `data/` | The database file is created here (not shared in git) |

## frontend/ (React + Vite)
| Folder / file | What it is for |
|---|---|
| `index.html`, `vite.config.js`, `package.json` | Page shell, build settings (also forwards /api to the backend in development), libraries |
| `.env.example` | Optional: API address if it is not on the same website |
| `public/` | Icons, install manifest, offline helper (`sw.js`, never caches /api) |
| `src/main.jsx` | Start of the app (wrapped in AuthGate) |
| `src/App.jsx` | List of pages and their addresses |
| `src/api/` | **The link to the backend** (below) |
| `src/pages/` | One file per screen |
| `src/components/` | Reusable pieces (checksheet screens, buttons, badges, editors, account box) |
| `src/layouts/` | Sidebar, top bar and phone menu around every page |
| `src/lib/` | Logic with no screens: checksheet maths, lot rules, approval steps (`approval.js`), backup file, photo shrinking |
| `src/data/` | Fixed data: AQL tables, checksheet spec, starting catalog, and `formats.js` (child part / backing material / fiber checksheet formats) |
| `src/store/` | `useStore.js`: the data the screens read and change |
| `src/fx/` | Moving background, dark-mode boot, English / Bahasa Melayu |
| `src/styles/` | Style sheets: `index.css` (main), `login.css` (login screen), `layout-fixes.css` (sidebar and top bar positioning), `widgets.css` (password eye, breadcrumb trail, delete button) |
| `src/extras.js` | Big toolbox of newer features (its header lists what is inside) |

### frontend/src/api/ (new)
| File | What it is for |
|---|---|
| `client.js` | Sends requests to the REST API with the login token |
| `sync.js` | Sends changes from the store to the server and applies other people's changes |
| `AuthGate.jsx` | Shows the login screen until logged in; starts the sync; sync status badge |

### New screens
| File | What it is for |
|---|---|
| `pages/Login.jsx` | Login screen: show/hide password, Caps Lock warning, remember username, dark mode and language buttons |
| `pages/Approvals.jsx` | List of checksheets waiting for verification / approval / returned |
| `pages/Users.jsx` | User management (admin): add, change role, switch off, reset password, delete |
| `components/AccountCard.jsx` | Account box in Settings: sign out, change password (with show/hide eye) |
| `components/PasswordInput.jsx` | Password box with a show / hide eye (used in Settings and Users) |
| `components/ApprovalPanel.jsx` | Sign-off steps and buttons on the checksheet page (submit, verify, approve, return) |
| `components/Collapse.jsx` | Expand / collapse for part cards when one DO has many parts (used in both inspection steps) |
| `components/ReceivingActions.jsx` | Edit DO number / date / supplier and Delete receiving (inspector while nothing is submitted, admin always) |
| `components/CatalogImport.jsx` | Catalog > Import from Excel / CSV: preview (new / already there / problem) then import |
| `components/CatalogList.jsx` | Catalog compact list view and the "Needs setup" flag |
| `lib/importSheet.js` | Reads .xlsx (built-in unzip, no libraries) and .csv, maps columns, plans the import, `setupIssue()` |
| `components/Breadcrumbs.jsx` | Trail + Back button in the top header (shows where you are and lets you go back) |

### Pages
`Dashboard`, `Inspections`, `NewInspection`, `InspectionDetail`, `InspectionSetup`, `InspectionResult`, `Checksheet`,
`LotCheck`, `Reports`, `Catalog`, `Settings`, `Login`, `Users`. Each file's header says what it does.

## What changed from the single-browser version
1. Files moved into `frontend/`; nothing inside was renamed.
2. `lib/n8nApi.js` was removed (it was never used). The new `src/api/` replaces the idea.
3. Data is now saved on the server; the browser keeps a copy only for a fast start.
4. AQL tables are shared (only admins can change them).
5. `sw.js` no longer caches API calls.

## Still open from earlier
- `frontend/src/styles/index.css` line 1 has a broken Google Fonts `@import` (the Barlow font may not load).
- Default weight limits in `frontend/src/data/checksheetSpec.js` (0.018 - 0.218 kg) do not match "0.118 kg +/- 10%".
