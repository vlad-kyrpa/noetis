# Preferences

Each user has one set of settings, stored as a single JSON object in `user_preferences.settings`.

| Setting | Meaning |
| --- | --- |
| `timeZone` | IANA zone name, such as `Europe/Berlin`. Dates and times are shown in it; storage stays in UTC |

## API

Both endpoints need an access token and act on the caller's own preferences only.

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /api/preferences` | `?timeZone=<browser zone>` | `{ timeZone }` |
| `PUT /api/preferences` | `{ timeZone }` | `{ timeZone }`, or `400` for an unknown zone |

- **First fetch.** The row is created with insert-or-ignore and then read, so parallel first fetches agree. An unknown or missing browser zone becomes `UTC`. Later fetches ignore the query.
- **Update.** An upsert, so it also works before the first fetch.
- **Known zones.** Any name the runtime's `Intl` accepts. Fixed offsets such as `+02:00` are refused.

## Stored document

The same zod schema checks the document before it is written and after it is read. Settings the schema does not know are ignored on read and dropped by the next save.

A stored document that fails the check is not repaired silently: `GET` answers `500` with `Stored preferences are invalid` and leaves the row as it is. The client then shows the browser zone, and saving a zone in Menu replaces the document.
