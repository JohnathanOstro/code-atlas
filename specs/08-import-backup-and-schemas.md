# Import, Backup, and Schemas

## Local storage

Use IndexedDB via Dexie for application data. Use localStorage only for small preferences such as language, theme, and last-opened project.

Provide:

- `Export all data` as a versioned JSON backup.
- `Export project` as a versioned JSON file.
- `Import` with validation and a preview before confirmation.
- Import modes where relevant: `Create copy`, `Merge`, and `Replace`.
- Local snapshots before Replace, permanent deletion, or roadmap replacement.
- Estimated local storage usage.
- A clear notice that clearing browser site data or the browser profile may erase local data.

Keep snapshots bounded to the latest ten per project. Store project logos locally with a 1 MB size limit. Do not support release file uploads.

## Import behavior

Validate JSON before writing. Imports must be atomic: a failure must leave existing data unchanged.

For `Create copy`, generate new IDs for the project and all its related entities, and update internal references.

For `Merge`, preserve progress, notes, activity history, and completion timestamps for existing records with matching IDs.

Before `Replace`, create a snapshot and show a clear confirmation. If the snapshot cannot be created, cancel the replacement.

Use date-only ISO strings (`YYYY-MM-DD`) for task due dates, milestone target dates, and planned release dates. Never convert these values to UTC or add a time. Display date-only values as `DD/MM/YY`.

Store activity timestamps as full ISO UTC timestamps and display them in the device’s local timezone.

## Required files

Include these files in the application repository:

- `roadmap.schema.json`
- `learning-plan.schema.json`
- `backup.schema.json`
- `cheatsheet-pack.schema.json`
- `roadmap.template.json`
- `learning-plan.template.json`
- `ROADMAP_FORMAT.md`
- `LEARNING_PLAN_FORMAT.md`

Provide access to the roadmap and learning templates and format guides from Settings. Include a copyable AI prompt for generating valid roadmap and learning-plan JSON.

JSON validation errors must identify the field or item that failed and explain the expected value.