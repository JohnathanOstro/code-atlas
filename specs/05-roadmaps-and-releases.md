# Roadmaps and Releases

## Roadmap

A roadmap contains milestones and tasks. Roadmap tasks link to the canonical project task by stable task ID. Do not duplicate task data.

Support three ways to create or update a roadmap:

- Import JSON or CSV.
- Create and edit milestones and tasks in the application.
- Apply a premade roadmap template.

Show a preview and validate imported files before applying them. Offer `Merge` and `Replace`. Before Replace, create a local snapshot. During Merge, preserve status, notes, activity history, and completion dates for existing tasks with matching IDs. Treat new IDs as new tasks, even if titles match.

Provide Timeline and Table views. Each milestone shows its title, description, optional target date, progress, status, and tasks. Completed tasks appear green with a check mark. Overdue open tasks receive a subtle warning.

Editing or completing a roadmap task updates the same task in Kanban and all linked views.

Allow users to download the roadmap JSON schema, template, and format guide from settings. Also provide an AI prompt for generating a valid roadmap file.

## Releases

Each release has a version, optional name and description, status, planned release date, optional actual release date, optional roadmap milestone link, checklist, and linked tasks. Store planned dates as date-only `YYYY-MM-DD`. Store actual release timestamps and activity events as ISO UTC.

Support release statuses: `Planned`, `In development`, `Testing`, `Released`, and `Cancelled`.

Provide a `New release` flow. Validate version uniqueness within the project. Allow prereleases such as Alpha, Beta, and Release Candidate, each with its own status, dates, notes, checklist, and version label.

Show counts of linked tasks that are open, completed, or blocked. Completing tasks or checklist items must not publish a release automatically.

Do not support release file uploads. Each release has an editable checklist, with default items such as passing tests, updated version, updated README and changelog, reviewed known issues, created Git tag, and release notes. Users can add, edit, reorder, and remove checklist items. Prereleases may start with a copy of the parent release checklist.