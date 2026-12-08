# REST API

Base address: `/api`. Data is JSON. Every address except login needs the header `Authorization: Bearer <token>`.
Errors look like `{ "error": "message" }` with status 400 (bad data), 401 (log in), 403 (not allowed), 404, 409, 429.

| Method | Address | Who | What it does |
|---|---|---|---|
| POST | `/auth/login` | anyone | `{username, password}` -> `{token, user}` |
| GET | `/auth/me` | logged in | the current user |
| POST | `/auth/password` | logged in | `{oldPassword, newPassword}` |
| GET | `/users` | admin | list users |
| POST | `/users` | admin | `{username, name, password, role}`; role is admin, manager, executive, inspector or viewer |
| PATCH | `/users/:id` | admin | change `name`, `role`, `active`, `password` |
| DELETE | `/users/:id` | admin | delete a user (not yourself, not the last active admin) |
| GET | `/inspections` | logged in | all inspections |
| GET | `/inspections/:id` | logged in | one inspection |
| PUT | `/inspections/:id` | admin, inspector (executive and manager: sign-off changes only) | create or replace -> `{key, version, seq}`. Refused with 403 when the change breaks the approval rules |
| DELETE | `/inspections/:id` | admin, inspector | delete (only an admin if a checksheet was already submitted) |
| GET | `/suppliers` | logged in | all suppliers (each has `models` and `parts`) |
| GET / PUT / DELETE | `/suppliers/:name` | read: all, write: admin, inspector | one supplier (URL-encode the name) |
| GET | `/settings/aql` | logged in | shared AQL tables |
| PUT | `/settings/aql` | admin | replace AQL tables |
| GET | `/sync?since=N` | logged in | everything changed after change-number N (0 = all) |
| GET | `/reports` | logged in | the three report tables (childpart, backing, fiber): form number, row count, column names |
| GET | `/reports/:format` | logged in | every checksheet row of that format; `?inspection=ID` for one receiving |
| GET | `/reports/:format/:id` | logged in | one checksheet row plus its `pieces` and `measurements` |

## Sync response
```json
{ "seq": 42,
  "inspections": { "upserts": [{ "key": "abc", "version": 3, "data": { } }], "deletes": [{ "key": "xyz", "version": 2 }] },
  "suppliers":   { "upserts": [], "deletes": [] },
  "settings":    { "upserts": [], "deletes": [] } }
```
The browser keeps the returned `seq` and asks again every 10 seconds with `?since=<seq>`.

## Shape of the documents
The server only checks the basics (an inspection has `id`, `supplier`, `status`, `lines`; a supplier has `supplier` and `models`).
The rest is the same data the screens already use (see `frontend/src/store/useStore.js`).

## Approval flow on a checksheet line
Each line in an inspection can carry `flow: { stage, history: [{ stage, by, name, at, note? }] }` with stage
`draft` -> `submitted` -> `verified` -> `approved` (or back to `draft` with a note). `by` must be the logged-in username.
The signatures are `sheet.checkedBy`, `sheet.verifiedBy` and `sheet.approvedBy`. See `backend/src/workflow.js` for every rule.
