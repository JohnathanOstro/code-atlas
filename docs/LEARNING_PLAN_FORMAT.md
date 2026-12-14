# Learning plan file format

A learning plan is a numbered list of lessons. Code Atlas tracks study you do **outside** the app; it is a planner, not a course platform. Files are validated and previewed before anything is written, and invalid files never change your data.

- JSON schema: [`schemas/learning-plan.schema.json`](../schemas/learning-plan.schema.json)
- Template: [`templates/learning-plan.template.json`](../templates/learning-plan.template.json)

## JSON structure

```json
{
  "schemaVersion": 1,
  "plan": { "title": "My learning plan", "description": "optional" },
  "lessons": [
    {
      "id": "l-binary",
      "title": "Binary data",
      "topics": ["bits", "bytes"],
      "status": "not_started",
      "resources": [{ "title": "Docs", "url": "https://example.com" }],
      "exercises": ["Print a byte in binary"],
      "notes": "optional",
      "confidence": 2,
      "estimatedMinutes": 60,
      "linkedTaskIds": ["t-repo"]
    }
  ]
}
```

### Fields

| Field | Required | Notes |
| --- | --- | --- |
| `schemaVersion` | yes | Always `1`. |
| `plan.title` | yes | |
| `lessons[].id` | yes | Unique, stable string. |
| `lessons[].title` | yes | Lessons are numbered in file order. |
| `topics`, `exercises` | no | Arrays of strings. |
| `resources` | no | Array of `{ "title", "url" }`; `url` is optional. |
| `status` | no | `not_started`, `in_progress`, `complete` or `needs_review`. |
| `confidence` | no | Whole number from 1 to 5. |
| `estimatedMinutes` | no | Whole number of minutes. |
| `linkedTaskIds` | no | IDs of existing project tasks. Unknown IDs are skipped with a warning. |

## Dates and times

Learning plan files contain no calendar dates. Study sessions record ISO UTC timestamps inside the app (they are not part of the plan file) and are displayed in the selected language's date format and your device's local time zone.

## Merge and Replace

- **Merge** adds new lessons and refreshes title, topics, resources, exercises and estimate for lessons with matching IDs. **Status, notes, confidence and study sessions are preserved.**
- **Replace** makes the plan match the file after creating a local snapshot. Lessons that are not in the file are removed together with their sessions; linked tasks are kept and only lose the link.

Completing a lesson never completes its linked tasks.
