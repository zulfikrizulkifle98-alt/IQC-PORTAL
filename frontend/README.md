# IQC Portal: frontend (React)

> This is the browser half. The server half is in `../backend`. See `../README.md` to run both and `../docs/FOLDER_GUIDE.md` for what each file does.

Incoming Quality Control portal for Sugihara Grand Industries Sdn. Bhd.
Receivings, inspections with the FR-QM-016(c) checksheet, lot check, AQL table, reports and catalog.

## Run it

```bash
npm install
npm run dev        # opens http://localhost:5173
npm run build      # production files in dist/
npm run preview    # test the production build
```

Needs Node 18 or newer. Data is saved on the backend through the REST API (see `src/api/`); the browser only keeps a copy.

## Important: how this folder was made

This folder was rebuilt from the finished portal file, not from your original source.
That means:

- The code is readable and split by page, but it is plain JavaScript that calls React directly
  (`jsx(...)`), not the original JSX or TypeScript.
- `src/styles/index.css` is the compiled stylesheet (Tailwind output). The Tailwind config and source
  classes were not available, so editing a class name in a page may need a matching rule in this file.
- The files in `src/fx/` and `src/extras.js` are the newer features: moving background, tap effects,
  Bahasa Melayu, dark mode, undo, shortcuts, tables, sidebar tree, live clock.

## Folder map

```
index.html              page shell, icons and install manifest
vite.config.js          Vite + React (base './', HashRouter)
public/                 manifest.webmanifest, sw.js (offline cache), icons
src/
  main.jsx              starts the app (HashRouter, StrictMode)
  App.jsx               routes
  extras.js             tables, top bar with live clock, sidebar tree, AQL page, lot history,
                        inspection date, undo, shortcuts, Excel export, photos, signatures
  styles/               index.css (compiled styles), checksheet.css (empty stub)
  fx/                   boot.js (theme and motion flags), i18n.js (EN / Bahasa Melayu), fx.js (motion layer)
  layouts/AppShell.jsx  page frame
  pages/                Dashboard, Inspections, InspectionDetail, InspectionSetup, InspectionResult,
                        NewInspection, LotCheck, Checksheet, Reports, Catalog, Settings
  components/           ChecksheetEntry, ChecksheetForm (printed A4 form), ChecksheetSummary,
                        SpecEditor, InspectionRow, ui, styles
  lib/                  checksheet (AQL sampling, judgement), utils, backup, image
  data/                 aql (editable AQL tables), catalog
  store/useStore.js     zustand store, saved to localStorage key iqc-portal-v2
```

## Data

Shared copy: on the server. Browser copy (quick start only) under `iqc-portal-v2` (inspections and catalog) and `iqc-aql-v1` (edited AQL table).
Use Settings > Export backup regularly. A backup from the single-file portal opens here, and the other way round.

## Install as an app and work offline

Put the built `dist/` folder on an https website. Chrome and Safari then offer Install / Add to Home Screen,
and `public/sw.js` keeps the last opened copy for offline use.
