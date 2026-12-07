# Tasks

Tasks belong to exactly one project. A task is one shared entity used by the Kanban board, Roadmap, Learning plan, and Releases. Never create copies to represent the same task in different areas.

## Task fields

Each task has:

- Stable, automatically generated `id`.
- Required title.
- Optional description.
- Status: `To do`, `In progress`, or `Completed`.
- Priority: `Low`, `Normal`, `High`, or `Critical`.
- Optional date-only due date in `YYYY-MM-DD`.
- Creation, update, and completion timestamps.
- Tags.
- Optional blocked flag and reason.
- Optional links to one lesson, milestone, and release.
- Optional short note and external links.

Store activity timestamps as ISO UTC. Display activity timestamps in the device’s local timezone. Display due dates as `DD/MM/YY`.

## Kanban

Show exactly three columns:

`To do | In progress | Completed`

Allow drag and drop between columns. Also provide keyboard-accessible controls for changing status.

Dropping a task in `Completed` sets its completion date. Moving it out of `Completed` reopens it and clears the active completion date while preserving the completion event in its activity history.

Within each column, sort by priority: Critical, High, Normal, Low. Allow manual ordering within the same priority.

Use priority colors with visible text labels. Low is gray, Normal and Completed use the configured success green, High is yellow, and Critical is red with white text. Blocked is a dark blue or purple badge with a lock icon; it is not a separate column and does not use the Critical red. Do not rely on color alone.

Show overdue open tasks with a subtle indicator. Show blocked task counts in the project and project health.

## Task creation and details

`Add task` creates a task in `To do` with Low priority, no due date, and no tags.

Selecting a task opens a side panel or dialog with editable task fields, links, notes, and activity history. Completion removes the active blocked state, while preserving block history.

Tasks due today appear in Overview only when they are still open. Calculate “today” using the device’s local calendar date. Exclude trashed tasks from active views and progress counts.

## Task views

Provide a full Tasks page with:

- Search by title, description, and tags.
- Filters for status, priority, tags, due date, blocked state, milestone, release, and linked lesson.
- Quick filters for blocked tasks, tasks without due dates, and tasks linked to a selected lesson.
- Sorting by due date, creation date, and priority.

Record activity events for task creation, status changes, priority changes, blocking, unblocking, and completion.

Move deleted tasks to Trash first. Allow restore from Trash. Permanent deletion is available only from Trash and requires confirmation.