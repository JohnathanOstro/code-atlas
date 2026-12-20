# Roadmap file format

Code Atlas imports roadmaps from **JSON** or **CSV**. Every file is validated and previewed before anything is written, and a failed validation never changes your data.

- JSON schema: [`schemas/roadmap.schema.json`](../schemas/roadmap.schema.json)
- Template: [`templates/roadmap.template.json`](../templates/roadmap.template.json)

## JSON structure

```json
{
  "schemaVersion": 1,
  "roadmap": { "title": "My roadmap", "description": "optional" },
  "milestones": [
    {
      "id": "ms-setup",
      "title": "Project setup",
      "description": "optional",
      "targetDate": "2026-03-31",
      "tasks": [
        { "id": "t-repo", "title": "Create the repository", "priority": "high" }
      ]
    }
  ]
}
```

### Fields

| Field | Required | Notes |
| --- | --- | --- |
| `schemaVersion` | yes | Always `1`. |
| `roadmap.title` | yes | Shown as the roadmap name. |
| `milestones[].id` | yes | Unique, stable string. Re-importing the same ID updates the same milestone. |
| `milestones[].title` | yes | |
| `milestones[].targetDate` | no | Date only, `YYYY-MM-DD`. No time and no timezone. |
| `tasks[].id` | yes | Unique, stable string. This is how a roadmap task points at the project's one canonical task. |
| `tasks[].title` | yes | |
| `tasks[].status` | no | `todo`, `in_progress` or `completed`. Defaults to `todo`. |
| `tasks[].priority` | no | `low`, `normal`, `high` or `critical`. Defaults to `normal` for imported tasks. |
| `tasks[].dueDate` | no | Date only, `YYYY-MM-DD`. |
| `tasks[].tags` | no | Array of strings. |
| `tasks[].description`, `note`, `blocked`, `blockedReason` | no | A task with `blocked: true` is shown as **Frozen** in the app. The field names stay `blocked` and `blockedReason`. |

IDs must be unique across the whole file. If an ID already belongs to a task in *another* project, the imported task receives a new ID (the preview tells you).

## Dates

Files always use the date-only format `YYYY-MM-DD` (for example `2026-03-31`), whatever interface language you use. Code Atlas stores these values unchanged and only *displays* them in the selected language's date format (for example `03/31/2026` in English (US), `31/03/2026` in English (UK), `31.03.2026` in Deutsch). Importing and exporting never converts them or adds a time or timezone.

## CSV structure

The first row is a header. Only `milestone_title` is required.

```csv
milestone_id,milestone_title,milestone_description,milestone_target_date,task_id,task_title,task_description,status,priority,due_date,tags
ms-setup,Project setup,,2026-03-31,t-repo,Create the repository,,todo,high,,setup
ms-setup,Project setup,,2026-03-31,t-cli,Add --help,,todo,normal,2026-03-15,cli|setup
```

Rows with the same `milestone_id` (or the same title when no ID is given) form one milestone. Separate several tags with `|` or `;`. Leave `task_id` empty only for one-off imports: without IDs, a second import creates the tasks again.

## Merge and Replace

- **Merge** adds new IDs as new tasks (even if a title matches an existing task) and updates plan fields (title, description, priority, due date, tags, milestone) of tasks with matching IDs. Their **status, notes, activity history and completion dates are preserved.**
- **Replace** makes the roadmap match the file. A local snapshot is created first; if it cannot be created, nothing is replaced. Tasks that were on the old roadmap but are not in the file are moved to Trash, so they can be restored.

## Using an AI assistant

Settings → *Roadmap and learning formats* has a copyable prompt that asks an AI assistant to produce a valid file. Always check the preview before applying.
