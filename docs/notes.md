# Notes module architecture

Note:

- id - Stable identifier used for updates, links, and storage.
- title - Concise, searchable name for the note.
- body - The note's full text content.
- createdAt - Timestamp recorded when the note is first created.
- updatedAt - Timestamp refreshed whenever the note changes.
- tags - Tag references used for organization and filtering.
- linkedTasks - References to tasks that the note supports or describes.
- linkedNotes - References to other notes with related context.

Operations

- create - Add a note with its initial content, tags, and links.
- update - Change note content, tags, or links while preserving its identity.
- remove(ids[]) - Delete one or more notes by identifier and clean up references where needed.
- get(ids[]) - Retrieve complete note data for one or more identifiers.
- find(filters, cursor) - Return notes that match the supplied filters. Returns one page of 50 as `{ records, nextCursor }`; see `docs/client.md`, "Paged lists".
  - filters
    - Every filter present combines with AND.
    - tags - `tags=a,b`: the note must carry **all** of these full labels; an unknown label returns `[]`.
    - tag - One full label; kept for compatibility and merged into `tags`.
    - viewId - The note must carry every tag of this owned `note` view; a task, foreign or unknown view returns `[]`.
    - text - Partial, case-insensitive match in the title **or** the body (used by search).
    - title - Partial, case-insensitive title match.
    - body - Partial, case-insensitive body-content match.
