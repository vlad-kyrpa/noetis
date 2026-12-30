# Calendar

The calendar lists events by week or month and creates, edits and deletes them. An event has a
title, description, tags and one time block; there are no all-day events.

## Time

- The backend stores and repeats events strictly in UTC. The regional time zone
  (`useRegional()`) only affects what is shown and typed, so a repeating event moves by an hour
  on the wall clock when local clocks change.
- `common/regional/zoned-time.ts` converts both ways:
  - A local time the clock **skips** moves forward by the length of the jump (03:30 becomes
    04:30).
  - A **repeated** local time means its first occurrence.
  - A day starts at its first instant, also when midnight itself is skipped.
- A saved instant is kept as it is while its date and time fields are unchanged, so editing the
  title never moves an event that sits in the second occurrence of a repeated hour.

## Screens

| Path | Screen |
| --- | --- |
| `/calendar` | Redirects to the week |
| `/calendar/week?date=…&tags=a,b` | Seven days from the regional first day |
| `/calendar/month?date=…&tags=a,b` | Every day of the month |
| `/calendar/new` | Create event |
| `/calendar/events/:eventId` | Edit or delete one event |

- **The URL is the state.** A missing or invalid `date` means today. Events must have every
  selected tag.
- Every day of the period is listed, also empty ones. An event shows under each local day it
  touches; one ending at exactly 00:00 does not show on the day starting there.
- **+** prefills the list's tags, and today, or the list's first day when today is not listed.
  It starts as a one-time event from 09:00 to 10:00.
- After a save the calendar opens on the day the event now starts, keeping the period and tags.
  A series change replaces rows, so the old event id may no longer exist.

## Repeats

- Daily, weekly, monthly or yearly, with an optional last day. A monthly or yearly repeat skips
  dates that do not exist.
- The form's last day is a local day. The API's `until` is the **exclusive** instant where the
  following local day starts. Saving always sends the end of the day shown, also when only the
  start time changed.
- **This and later** ends the earlier part of a series right after its last remaining day.
- Saving or deleting an event of a series asks **Only this day** or **This and later**. When the
  repeat rule changed, only **This and later** is offered.
- A one-time event is saved without a question; giving it a repeat saves it as `thisAndLater`.
  Removing the repeat with **This and later** ends the series and keeps the edited day.

## API

Instants are ISO 8601 UTC strings; responses use the usual success/failure envelope.

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /api/events` | `from`, `to`, optional `tags=a,b` | Events overlapping the range, oldest first, unpaged, at most 32 days |
| `GET /api/events/:id` | - | One event, or `404` |
| `POST /api/events` | `{ title, description, tags, startsAt, endsAt, repeat }` | `201 { startsAt }` |
| `PUT /api/events/:id` | `{ scope, event }`; `event` has `repeat` only for `thisAndLater` | `{ startsAt }`, `404` or `409` |
| `DELETE /api/events/:id` | `{ scope }` | `{ id }`, `404` or `409` |

`repeat` is `null` or `{ frequency, until }`, and `scope` is `one` or `thisAndLater`.

The form checks the backend's `400` rules before sending: the end is after the start, a repeating
block is no longer than 1, 7, 28 or 365 days, a series starts at most 10 years ago and its last
day is not before the start. A `409` keeps the form as typed and asks to reload.

## Client module

`client/src/modules/calendar/`: `api/` (clients, decoders, validation, failure wording), `views/`
(pure logic: periods, URL, grouping, form drafts, save scopes), `hooks/`, `components/` and
`pages/`. All event reads are cached under `CacheKey.Events`, which every event change clears.
The tag filter reads `GET /api/tags` uncached, because saving any record can create tags.
