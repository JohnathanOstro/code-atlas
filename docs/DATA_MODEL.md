# Data model

This document describes how Code Atlas data is **built and stored**: which entities exist, what fields they have, how they relate, how they are validated, how they live in IndexedDB, and what happens when data is changed, moved or deleted. It is written for developers. How the data *looks* to users is not covered here.

For how the code is organised see [ARCHITECTURE.md](ARCHITECTURE.md). For the user-facing file formats see [ROADMAP_FORMAT.md](ROADMAP_FORMAT.md) and [LEARNING_PLAN_FORMAT.md](LEARNING_PLAN_FORMAT.md).

**Sources of truth in the code**

| What | Where |
| --- | --- |
| Entity shapes, enums, TypeScript types, file formats | `src/domain/schemas.ts` (Zod) |
| Tables and indexes, non-Zod record types (`TrashItem`, `Snapshot`, `MetaRow`) | `src/db/db.ts` |
| Behavior rules (lifecycle, cascades, side effects) | the services in `src/db/*.ts` |
| Project bundles, copy/ID remapping, reference checks | `src/db/bundle.ts` |
| Import modes and merge rules | `src/db/importer.ts`, `roadmap.ts`, `learning.ts` |
| Pure derived values | `src/domain/helpers.ts` |
| JSON Schema files (generated from the Zod schemas) | `schemas/*.schema.json` |

Contents

1. [Overview](#1-overview)
2. [Conventions shared by all entities](#2-conventions-shared-by-all-entities)
3. [Entities and fields](#3-entities-and-fields)
4. [Relationships](#4-relationships)
5. [Validation](#5-validation)
6. [Storage in IndexedDB](#6-storage-in-indexeddb)
7. [Rules, constraints and lifecycles](#7-rules-constraints-and-lifecycles)
8. [Moving data: export, import, copy, snapshots](#8-moving-data-export-import-copy-snapshots)
9. [File formats](#9-file-formats)
10. [Evolving the model](#10-evolving-the-model)

---

## 1. Overview

Code Atlas manages **projects**. Everything a user works with (tasks, a roadmap, a learning plan, notes, releases) belongs to exactly one project. Cheat sheet content is shared between projects, with project-specific additions.

```
                                   ┌──────────────┐
                                   │   Project    │
                                   └──────┬───────┘
        every child row carries `projectId`│
 ┌──────────┬────────────┬────────────┬────┴─────┬───────────┬───────────┬─────────────┐
 │          │            │            │          │           │           │             │
Task     Roadmap     LearningPlan    Note     Release     Activity   custom CheatEntry  (also in
 │         │             │            │          │         events     (projectId set)   Trash /
 │         └─Milestone   └─Lesson ────┘          └─Prerelease                           Snapshots)
 │              ▲            ▲  └─LearningSession
 └──────────────┴────────────┘ (a task may link to ONE milestone, ONE lesson, ONE release)
```

### Entity catalogue

| Entity | TypeScript type | Dexie table | Project-scoped? | In a project bundle? |
| --- | --- | --- | --- | --- |
| Project | `Project` | `projects` | is the scope | `project` |
| Task | `Task` | `tasks` | yes | `tasks` |
| Roadmap | `Roadmap` | `roadmaps` | yes | `roadmaps` |
| Milestone | `Milestone` | `milestones` | yes | `milestones` |
| Learning plan | `LearningPlan` | `learningPlans` | yes | `learningPlans` |
| Lesson | `Lesson` | `lessons` | yes | `lessons` |
| Learning session | `LearningSession` | `learningSessions` | yes | `sessions` |
| Note | `Note` | `notes` | yes | `notes` |
| Release | `Release` | `releases` | yes | `releases` |
| Prerelease | `Prerelease` | `prereleases` | yes | `prereleases` |
| Activity event | `ActivityEvent` | `activity` | yes | `activity` |
| Cheat sheet pack | `CheatPack` | `cheatsheetPacks` | no (global) | no (user packs go in the backup's `packs`) |
| Cheat sheet entry | `CheatEntry` | `cheatsheetEntries` | premade: no; custom: yes | `customEntries` (custom only) |
| Trash item | `TrashItem` | `trash` | has `projectId` | no |
| Snapshot | `Snapshot` | `snapshots` | has `projectId` | no |
| Meta flag | `MetaRow` | `meta` | no | no |

The first eleven rows plus entries and packs are **user data**. `trash`, `snapshots` and `meta` are **bookkeeping** that supports safety features.

---

## 2. Conventions shared by all entities

**Identifiers**
- `id` is a string primary key. New records use `crypto.randomUUID()` (UUID v4, via `uid()` in `src/lib/utils.ts`).
- Imported files may bring their own stable string IDs (any non-empty string). When such an ID already belongs to a record of *another* project it is remapped to a fresh UUID (roadmap and learning imports) or the import is refused (backup Merge/Replace). Create copy always remaps every ID.
- Premade cheat sheet entries have deterministic IDs: `"<packId>:<slug of the entry name>"` (a numeric suffix is added on collision).

**Project scoping.** Every child record has `projectId: string`. This is what makes projects independent and makes export, copy, trash and delete a matter of "all rows with this `projectId`". Every table that holds project data has an index on `projectId`.

**Timestamps and dates.** There are exactly two kinds, and they are never mixed:

| Kind | Format | Zod type | Used for | Converted? |
| --- | --- | --- | --- | --- |
| **Date-only** | `YYYY-MM-DD` | `dateOnly` | `Task.dueDate`, `Milestone.targetDate`, `Release.plannedDate`, `Prerelease.plannedDate` | **Never.** No time, no UTC, no time zone |
| **Instant** | ISO 8601 UTC, e.g. `2026-03-05T23:30:00.000Z` | `isoUtc` | `createdAt`, `updatedAt`, `completedAt`, `lastOpenedAt`, `releasedAt`, `startedAt`, `endedAt`, activity `at`, trash `deletedAt`, snapshot `createdAt` | Formatted for display only (`src/lib/dates.ts`) |

**Optional vs nullable.** Optional text fields are `T | undefined` (omitted). Optional links, dates and numbers are `T | null | undefined` (`.nullish()`): `null` means "explicitly empty" and is how a cleared link is written (for example `milestoneId: null`). Code treats `null` and `undefined` the same ("no value").

**Arrays default to empty.** `tags`, `links`, `topics`, `exercises`, `checklist`, … use `.default([])`, so older files without them still parse.

**Ordering.** User-orderable lists use a numeric `order` (`Task`, `Milestone`, `Lesson`). Values only need to sort correctly; they are renumbered when items are moved. Tasks in a Kanban column are shown by **priority first, then `order`, then `createdAt`**.

**Soft references.** A few fields reference other rows by ID without being part of the integrity checks (see [§4](#4-relationships)): `ActivityEvent.entityId`, `Project.packIds`, `Project.hiddenEntryIds`, `Project.favoriteEntryIds`, `CheatEntry.packId` and `CheatEntry.copyOf`.

**Derived values are not stored.** Milestone status, progress percentages, open/blocked counts, the "active milestone", release task counts and checklist progress are computed from the stored rows (`src/domain/helpers.ts`).

---

## 3. Entities and fields

Notation: **Req** = required in the stored record; defaults show what the schema fills in when the value is missing (imports and restores); `—` = no default.

### 3.1 Project

Table `projects` · type `Project` · created by `createProject`, `duplicate`/copy, import.

| Field | Type | Req | Default / constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | string | ✔ | non-empty | |
| `name` | string | ✔ | trimmed, min length 1 | Display name. Not required to be unique |
| `description` | string | | — | |
| `goal` | string | | — | |
| `type` | enum | | `'custom'` | `cli_tool` `web_app` `desktop_app` `programming_language` `operating_system` `library` `game_engine` `custom` |
| `icon` | `ProjectIcon` | | `{ kind: 'default' }` | See below |
| `accent` | string | | `'#5EA8FF'` | CSS color |
| `languages` | string[] | | `[]` | Programming languages |
| `technologies` | string[] | | `[]` | Libraries and frameworks |
| `tools` | string[] | | `[]` | Development tools |
| `localPath` | string | | — | Stored text only; the app never reads the file system |
| `commands` | string[] | | `[]` | Stored and shown, **never executed** |
| `repoUrl` | string | | — | A link only; no GitHub API access |
| `packIds` | string[] | | `[]` | Selected cheat sheet packs (soft refs to `cheatsheetPacks.id`) |
| `hiddenEntryIds` | string[] | | `[]` | Cheat entries hidden in this project (soft refs) |
| `favoriteEntryIds` | string[] | | `[]` | Project-level favorites (soft refs) |
| `nextAction` | string | | — | Free text shown on Overview |
| `settings` | `ProjectSettings` | | all defaults below | |
| `archived` | boolean | | `false` | **Not indexed** (booleans cannot be keys) |
| `createdAt` | instant | ✔ | | |
| `updatedAt` | instant | ✔ | | Bumped by `updateProject` |
| `lastOpenedAt` | instant \| null | | — | Set by `touchProject`; used for "recent" ordering |

`ProjectIcon` is a discriminated union on `kind`:

| `kind` | Extra fields | Constraint |
| --- | --- | --- |
| `default` | none | Generated from the project name |
| `image` | `dataUrl: string` | max 1 450 000 characters (≈ 1 MB image as a base64 data URL) |
| `initials` | `text` (max 3 chars), `bg` | |
| `builtin` | `name`, `color` | `name` must be a key of the bundled icon set; unknown names render a fallback icon |

`ProjectSettings` (all optional, defaulted): `openPanelOnCreate` (`true`), `showOverdue` (`true`), `releaseChecklist` (`string[]`, default `[]`; `createProject` fills it with the localized default items), `prereleaseCopiesChecklist` (`true`).

### 3.2 Task

Table `tasks` · type `Task` · **the central entity**. A task is one row, used by the Kanban board, Roadmap, Learning and Releases (see [§4](#4-relationships)).

| Field | Type | Req | Default / constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | string | ✔ | | |
| `projectId` | string | ✔ | | Owner project |
| `title` | string | ✔ | trimmed, min 1 | |
| `description` | string | | — | |
| `status` | enum | ✔ | `todo` \| `in_progress` \| `completed` | **No schema default**; `createTask` sets `todo` |
| `priority` | enum | ✔ | `low` \| `normal` \| `high` \| `critical` | **No schema default**; `createTask` sets `low` |
| `dueDate` | date-only \| null | | — | Indexed |
| `createdAt` | instant | ✔ | | |
| `updatedAt` | instant | ✔ | | Bumped on every change |
| `completedAt` | instant \| null | | — | The **active** completion date; `null` while open |
| `tags` | string[] | | `[]` | |
| `blocked` | boolean | | `false` | Shown as **Frozen** in the UI. Field name unchanged for compatibility |
| `blockedReason` | string | | — | Only meaningful while `blocked` is true |
| `lessonId` | string \| null | | — | Link to **one** lesson. Indexed |
| `milestoneId` | string \| null | | — | Link to **one** milestone. Indexed |
| `releaseId` | string \| null | | — | Link to **one** release. Indexed |
| `note` | string | | — | Short note on the task (not a `Note` entity) |
| `links` | string[] | | `[]` | External URLs (UI validates `http(s)`; the schema does not) |
| `order` | number | | `0` | Manual ordering within the same priority |

Example stored row:

```json
{
  "id": "6f1c…", "projectId": "a2b9…", "title": "Parse the header",
  "status": "in_progress", "priority": "high", "dueDate": "2026-12-12",
  "createdAt": "2026-11-20T09:00:00.000Z", "updatedAt": "2026-12-05T10:00:00.000Z", "completedAt": null,
  "tags": ["format"], "blocked": false, "links": [], "order": 4,
  "milestoneId": "c0de…", "lessonId": "d00d…", "releaseId": null
}
```

### 3.3 Roadmap

Table `roadmaps` · type `Roadmap`. **One per project** (enforced by `ensureRoadmap`, not by an index). It is created lazily and mostly acts as the parent of milestones.

| Field | Type | Req | Default / constraints |
| --- | --- | --- | --- |
| `id`, `projectId` | string | ✔ | |
| `title` | string | ✔ | min 1 (`'Roadmap'` when created lazily) |
| `description` | string | | — |
| `createdAt`, `updatedAt` | instant | ✔ | |

A roadmap does **not** store its tasks. The roadmap view is computed by grouping tasks on `Task.milestoneId`.

### 3.4 Milestone

Table `milestones` · type `Milestone`.

| Field | Type | Req | Default / constraints | Notes |
| --- | --- | --- | --- | --- |
| `id`, `projectId` | string | ✔ | | |
| `roadmapId` | string | ✔ | | Parent roadmap |
| `title` | string | ✔ | trimmed, min 1 | |
| `description` | string | | — | |
| `targetDate` | date-only \| null | | — | |
| `order` | number | | `0` | Position in the roadmap |
| `createdAt`, `updatedAt` | instant | ✔ | | |

There is **no stored status**. `milestoneStatus(tasks)` returns `planned` (no tasks, or all `todo`), `completed` (all tasks completed) or `in_progress`.

### 3.5 Learning plan

Table `learningPlans` · type `LearningPlan`. **One per project** (`ensurePlan`). Fields: `id`, `projectId`, `title` (min 1; `'Learning plan'` when created lazily), `description?`, `createdAt`, `updatedAt`.

### 3.6 Lesson

Table `lessons` · type `Lesson`.

| Field | Type | Req | Default / constraints | Notes |
| --- | --- | --- | --- | --- |
| `id`, `projectId` | string | ✔ | | |
| `planId` | string | ✔ | | Parent learning plan |
| `order` | number | | `0` | The lesson number is its position in this order |
| `title` | string | ✔ | trimmed, min 1 | |
| `topics` | string[] | | `[]` | |
| `status` | enum | | `'not_started'` | `not_started` `in_progress` `complete` `needs_review` |
| `resources` | `{ title: string (min 1); url?: string }[]` | | `[]` | |
| `exercises` | string[] | | `[]` | |
| `notes` | string | | — | |
| `confidence` | integer 1–5 \| null | | — | |
| `estimatedMinutes` | integer ≥ 0 \| null | | — | |
| `createdAt`, `updatedAt` | instant | ✔ | | |

Linked tasks are **not stored on the lesson**; they are the tasks whose `lessonId` equals the lesson's `id`.

### 3.7 Learning session

Table `learningSessions` · type `LearningSession`. A record of study done outside the app.

| Field | Type | Req | Constraints |
| --- | --- | --- | --- |
| `id`, `projectId`, `lessonId` | string | ✔ | |
| `startedAt` | instant | ✔ | |
| `endedAt` | instant \| null | | `null`/absent = session still open |
| `goal`, `summary` | string | | |
| `confidenceAfter` | integer 1–5 \| null | | |
| `outcome` | `complete` \| `in_progress` \| `needs_review` \| null | | Set when the session finishes |

At most **one open session per lesson** (`startSession` returns the existing one).

### 3.8 Note

Table `notes` · type `Note`.

| Field | Type | Req | Default / constraints | Notes |
| --- | --- | --- | --- | --- |
| `id`, `projectId` | string | ✔ | | |
| `title` | string | ✔ | trimmed, min 1 | |
| `body` | string | ✔ | min 1 | |
| `type` | enum | | `'general'` | `general` `technical_decision` `problem_solution` `research` `idea` `release_note` |
| `tags`, `links` | string[] | | `[]` | `links` are external resources |
| `taskId`, `lessonId`, `milestoneId`, `releaseId` | string \| null | | — | Each links to at most one item of that kind |
| `createdAt`, `updatedAt` | instant | ✔ | | `updatedAt` changes on every autosave |

### 3.9 Release

Table `releases` · type `Release`.

| Field | Type | Req | Default / constraints | Notes |
| --- | --- | --- | --- | --- |
| `id`, `projectId` | string | ✔ | | |
| `version` | string | ✔ | trimmed, min 1 | **Unique within the project**, shared with prerelease versions, compared case-insensitively (service rule) |
| `name`, `description` | string | | — | |
| `status` | enum | | `'planned'` | `planned` `in_development` `testing` `released` `cancelled` |
| `plannedDate` | date-only \| null | | — | |
| `releasedAt` | instant \| null | | — | Set/cleared by status changes (see [§7](#7-rules-constraints-and-lifecycles)) |
| `milestoneId` | string \| null | | — | Optional link to a milestone |
| `checklist` | `ChecklistItem[]` | | `[]` | `{ id, text, done (default false) }` |
| `createdAt`, `updatedAt` | instant | ✔ | | |

Linked tasks are the tasks whose `releaseId` equals the release's `id`.

### 3.10 Prerelease

Table `prereleases` · type `Prerelease`. Same shape as a release, plus:

| Field | Type | Req | Notes |
| --- | --- | --- | --- |
| `releaseId` | string | ✔ | Parent release |
| `kind` | `alpha` \| `beta` \| `rc` | ✔ | |
| `version` | string | ✔ | A label such as `0.1.0-alpha.1`; unique in the project (same namespace as release versions) |
| `status` | enum | | Same values as releases, default `planned` |
| `plannedDate`, `releasedAt`, `checklist`, `createdAt`, `updatedAt` | | | As for releases |
| `notes` | string | | Prerelease notes |

Prereleases have **no** `name`, `description` or `milestoneId`, and no direct task links (tasks link to the parent release).

### 3.11 Activity event

Table `activity` · type `ActivityEvent`. Append-only history, written by services.

| Field | Type | Req | Notes |
| --- | --- | --- | --- |
| `id`, `projectId` | string | ✔ | |
| `entityType` | string | ✔ | `'task'`, `'release'` or `'lesson'` |
| `entityId` | string | ✔ | Soft reference to the entity (it may no longer exist) |
| `type` | string | ✔ | See below |
| `at` | instant | ✔ | |
| `data` | `Record<string, unknown>` | | Event details such as `{ title, from, to, reason, source }` |

Event types written today: `task.created`, `task.status_changed` (`from`, `to`), `task.priority_changed` (`from`, `to`), `task.blocked` (`reason`), `task.unblocked`, `task.completed`, `task.reopened`, `release.created`, `release.status_changed`, `lesson.session_started`, `lesson.session_finished` (`outcome`). The string `type` is open-ended; unknown types display as their raw name.

### 3.12 Cheat sheet pack and entry

**Pack** (`cheatsheetPacks`, type `CheatPack`, a plain TypeScript interface rather than a Zod schema):

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Stable, e.g. `python`, `git`, `custom-pl` |
| `tab` | `'pl'` \| `'cli'` | Programming languages or CLI tools |
| `name` | string | |
| `language` | string | For PL packs: the language it belongs to (`'Python'`, `'C#'`) |
| `layer` | `language` \| `library` \| `framework` \| `tool` | Drives the sidebar grouping |
| `version` | number | Bumping it makes `ensurePremadePacks` reinstall the premade content |
| `description` | string | |
| `premade` | boolean | `true` for bundled packs and the two `custom-*` pseudo packs; `false` for user-imported packs |

**Entry** (`cheatsheetEntries`, type `CheatEntry`, `cheatEntrySchema`):

| Field | Type | Req | Default / constraints |
| --- | --- | --- | --- |
| `id` | string | ✔ | |
| `packId` | string | ✔ | Pack it belongs to (`custom-pl` / `custom-cli` for project entries not tied to a pack) |
| `projectId` | string \| null | | `null` for shared (premade/imported) entries; the project's ID for **custom** entries |
| `name`, `syntax` | string | ✔ | min 1 |
| `short`, `description` | string | | `''` |
| `category` | string | | `'General'` |
| `section` | `'core'` \| `'stdlib'` | | Only used by language packs |
| `tags`, `examples`, `mistakes` | string[] | | `[]` |
| `docsUrl` | string (URL) | | — |
| `dangerous` | boolean | | `false` |
| `danger` | string | | Explanation; required in practice whenever `dangerous` is true (tests enforce it for premade packs; the UI enforces it for custom entries) |
| `custom` | boolean | | `false` |
| `copyOf` | string \| null | | ID of the premade entry a project-specific copy was made from |

Shared entries are **never edited in place**. Customizing creates a custom copy (`projectId` set, `custom: true`, `copyOf` set) and adds the original's ID to `Project.hiddenEntryIds`.

### 3.13 Trash item (internal)

Table `trash` · interface `TrashItem` in `db.ts`.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Trash row ID (not the entity ID) |
| `kind` | `'project'` \| `'task'` \| `'note'` | The only kinds that can be trashed |
| `projectId` | string | |
| `entityId` | string | ID of the deleted entity |
| `title` | string | For listing |
| `deletedAt` | instant | |
| `payload` | unknown | The complete record, or for a project the complete **project bundle** |

### 3.14 Snapshot (internal)

Table `snapshots` · interface `Snapshot`: `id`, `projectId`, `projectName`, `createdAt`, `reason`, `bundle` (a full `ProjectBundle`). `reason` is one of `roadmap-replace`, `learning-replace`, `import-replace`, `permanent-delete`, `manual`. Only the **latest 10 per project** are kept.

### 3.15 Meta (internal)

Table `meta` · interface `MetaRow { key: string; value: unknown }`. Keys in use:

| Key | Value |
| --- | --- |
| `favorites` | `string[]`: global cheat sheet favorite entry IDs |
| `backupState` | `{ lastExportAt?, snoozedUntil?, remindersOff? }` |
| `demoSeeded` | `boolean`: the local demo file was already imported once |
| `wizardDraft` | the unfinished new-project wizard draft |

`localStorage` additionally holds small preferences (`ca.lang`, `ca.theme`, `ca.motion`, `ca.sidebar`, `ca.lastProject`). It never holds entity data.

---

## 4. Relationships

IndexedDB has **no foreign keys**. Relationships are plain ID fields; they are kept consistent by the services, and checked when data is imported.

### Entity relationship diagram

```
Project 1 ──────< Task                     Task.projectId
Project 1 ──────< Roadmap (max 1)          Roadmap.projectId
Roadmap 1 ──────< Milestone                Milestone.roadmapId   (+ Milestone.projectId)
Project 1 ──────< LearningPlan (max 1)     LearningPlan.projectId
LearningPlan 1 ─< Lesson                   Lesson.planId         (+ Lesson.projectId)
Lesson 1 ───────< LearningSession          LearningSession.lessonId
Project 1 ──────< Note                     Note.projectId
Project 1 ──────< Release                  Release.projectId
Release 1 ──────< Prerelease               Prerelease.releaseId  (+ Prerelease.projectId)
Project 1 ──────< ActivityEvent            ActivityEvent.projectId
Project 1 ──────< custom CheatEntry        CheatEntry.projectId
CheatPack 1 ────< CheatEntry               CheatEntry.packId

Task      >──── 0..1 Milestone             Task.milestoneId
Task      >──── 0..1 Lesson                Task.lessonId
Task      >──── 0..1 Release               Task.releaseId
Note      >──── 0..1 Task / Lesson / Milestone / Release     Note.taskId / lessonId / milestoneId / releaseId
Release   >──── 0..1 Milestone             Release.milestoneId
```

`1 ──<` is one-to-many; `>── 0..1` is a nullable many-to-one reference.

### Reference fields (checked on import)

| Field | Points to | Cardinality |
| --- | --- | --- |
| `*.projectId` | `projects.id` | many → one |
| `Task.milestoneId` / `lessonId` / `releaseId` | `milestones` / `lessons` / `releases` | many → zero or one |
| `Milestone.roadmapId` | `roadmaps` | many → one |
| `Lesson.planId` | `learningPlans` | many → one |
| `LearningSession.lessonId` | `lessons` | many → one |
| `Note.taskId` / `lessonId` / `milestoneId` / `releaseId` | `tasks` / `lessons` / `milestones` / `releases` | many → zero or one |
| `Release.milestoneId` | `milestones` | many → zero or one |
| `Prerelease.releaseId` | `releases` | many → one |

`findBrokenRelations(bundle)` verifies every one of these against the records in a bundle. A file with a dangling reference is rejected with a message naming the field.

### Soft references (not checked)

`ActivityEvent.entityId`, `Project.packIds`, `Project.hiddenEntryIds`, `Project.favoriteEntryIds`, `CheatEntry.packId`, `CheatEntry.copyOf`, `TrashItem.entityId`. These may point at records that no longer exist; consumers tolerate that.

### Relationships that are derived, not stored

| Relationship | How it is found |
| --- | --- |
| Roadmap → its tasks | tasks whose `milestoneId` is one of the roadmap's milestones |
| Milestone → tasks | `Task.milestoneId === milestone.id` |
| Lesson → linked tasks | `Task.lessonId === lesson.id` |
| Release → linked tasks | `Task.releaseId === release.id` |
| Project → progress, open/frozen counts | computed from the project's tasks |

This is the mechanism behind "**one canonical task**": there is no second copy to keep in sync, so changing a task anywhere changes it everywhere.

### Project-level invariants kept by services

- One roadmap and one learning plan per project (created on first use).
- Release and prerelease `version` strings are unique per project (case-insensitive, trimmed).
- A task, note, milestone, lesson, release, session or prerelease always has the same `projectId` as everything it references. Services create links only inside one project; the import checks reject cross-project conflicts.

---

## 5. Validation

Validation happens at **different points**, with different strictness.

| Where | What is checked | By |
| --- | --- | --- |
| **Imports and restores** (backup, project file, roadmap, learning plan, pack, snapshot restore, trash restore of a project) | Full structure, types, enums, date formats, unique IDs inside the file, and (bundles) all reference fields | Zod (`src/domain/schemas.ts`) + `findBrokenRelations` |
| **User input in forms** | Required fields, `http(s)` URLs, version uniqueness, logo ≤ 1 MB, "explain why it is dangerous" for custom entries | Component code and services |
| **Services** | Lifecycle rules (completion, frozen state, release dates), uniqueness of versions, single open session per lesson | `src/db/*.ts` |
| **Reading from IndexedDB** | Nothing. Rows are trusted | n/a |
| **Writing to IndexedDB** | Nothing beyond Dexie's key rules. Dexie/IndexedDB does not enforce shapes | n/a |

Consequences for developers:

- Services must **tolerate missing optional values** in rows read from the database (rows written by older versions are not re-parsed).
- New required behavior should be enforced in a **service**, with a Zod default so imports of older files still pass.

### Zod specifics

- Types are derived: `type Task = z.infer<typeof taskSchema>` (the *output* type, with defaults applied).
- `dateOnly` = regex `^\d{4}-\d{2}-\d{2}$` **plus** a real-calendar-date check (so `2026-02-30` fails). `isoUtc` = `z.string().datetime()` (must end in `Z`).
- `name`/`title` fields use `.trim().min(1)`.
- Nested defaults use `.prefault({})` (Zod 4) so a missing `settings` object is filled in with all its defaults.
- File schemas (`roadmapFileSchema`, `learningPlanFileSchema`) add `superRefine` checks for **duplicate milestone, task and lesson IDs** within the file.
- `backupSchema` pins `app: 'code-atlas'` and `schemaVersion: 1`.

### Error reporting

Parsers return `Result<T>` (`{ ok: true, value, warnings } | { ok: false, errors }`) instead of throwing. `formatIssues` renders each Zod issue as `path ("item label").field: message`, for example:

```
milestones[0] ("Setup").tasks[1] ("Add CI").dueDate: Expected a real calendar date in YYYY-MM-DD format…
```

A failed validation never writes anything.

### JSON Schema files

`schemas/roadmap.schema.json`, `learning-plan.schema.json`, `backup.schema.json` and `cheatsheet-pack.schema.json` are generated from the Zod schemas by `npm run schemas`. They describe the *input* format (so defaulted fields are optional). Cross-field rules (unique IDs, real calendar dates, reference integrity) can only be enforced by the runtime validation.

---

## 6. Storage in IndexedDB

### Database

- Name: **`code-atlas`**. One `AtlasDB extends Dexie` instance is exported as `db`.
- Dexie schema **version 1**. Tables and indexes (the first name is the primary key):

| Table | Stores | Indexes |
| --- | --- | --- |
| `projects` | `id` | `lastOpenedAt`, `updatedAt` |
| `tasks` | `id` | `projectId`, `status`, `milestoneId`, `lessonId`, `releaseId`, `dueDate` |
| `roadmaps` | `id` | `projectId` |
| `milestones` | `id` | `projectId`, `roadmapId` |
| `learningPlans` | `id` | `projectId` |
| `lessons` | `id` | `projectId`, `planId` |
| `learningSessions` | `id` | `projectId`, `lessonId` |
| `notes` | `id` | `projectId`, `updatedAt` |
| `releases` | `id` | `projectId` |
| `prereleases` | `id` | `projectId`, `releaseId` |
| `cheatsheetPacks` | `id` | `tab` |
| `cheatsheetEntries` | `id` | `packId`, `projectId` |
| `trash` | `id` | `projectId`, `kind`, `deletedAt` |
| `activity` | `id` | `projectId`, `entityId`, `at` |
| `snapshots` | `id` | `projectId`, `createdAt` |
| `meta` | `key` | none |

Records are stored as **plain structured-cloneable objects** (the same shape as the Zod output). Arrays and nested objects (`tags`, `checklist`, `settings`, `icon`) live inside the row; there are no join tables.

### Indexing rules and what they imply

- An index only contains rows whose value is a valid IndexedDB key. **Booleans, `null` and `undefined` are not valid keys**, so a row with `dueDate: null` is simply absent from the `dueDate` index, and `archived`, `blocked`, `dangerous` and `custom` cannot be indexed. Filter such fields in memory.
- Add an index only to **query** by a field. Adding a non-indexed field needs no database change.
- Cross-project queries (dashboard totals, global search) read whole tables and filter in memory. The data set is small by design.

### Typical queries

```ts
db.tasks.where('projectId').equals(projectId).toArray()         // a project's tasks
db.tasks.where('milestoneId').anyOf(ids).modify({ milestoneId: null })  // unlink on delete
db.milestones.where('roadmapId').equals(roadmap.id).toArray()
db.activity.where('entityId').equals(taskId).toArray()          // a task's history
db.cheatsheetEntries.where('packId').equals(packId).toArray()
```

### Transactions

Multi-table changes run in one Dexie transaction, usually `db.transaction('rw', db.tables, …)`. A thrown error aborts the transaction and **rolls back every write in it**, including the snapshot taken for a Replace. Nested service calls join the outer transaction.

### What lives where

| Data | Location |
| --- | --- |
| All entities, trash, snapshots, activity | IndexedDB tables above |
| Flags and drafts (`favorites`, `backupState`, `demoSeeded`, `wizardDraft`) | IndexedDB `meta` |
| Preferences (language, theme, motion, sidebar, last project) | `localStorage` |
| Bundled content (premade packs, templates) | In the JavaScript bundle; premade packs are copied into IndexedDB on every start |

### Size notes

- The largest items are project logos stored as data URLs (≤ 1 MB each) and snapshots (a full copy of a project, up to ten per project).
- Persistent storage is requested where supported (`navigator.storage.persist()`), but it is a request, not a guarantee. Backups are the real protection.

---

## 7. Rules, constraints and lifecycles

### 7.1 Required fields at a glance

| Entity | Must have |
| --- | --- |
| Project | `id`, `name`, `createdAt`, `updatedAt` |
| Task | `id`, `projectId`, `title`, `status`, `priority`, `createdAt`, `updatedAt` |
| Roadmap | `id`, `projectId`, `title`, timestamps |
| Milestone | `id`, `projectId`, `roadmapId`, `title`, timestamps |
| Learning plan | `id`, `projectId`, `title`, timestamps |
| Lesson | `id`, `projectId`, `planId`, `title`, timestamps |
| Learning session | `id`, `projectId`, `lessonId`, `startedAt` |
| Note | `id`, `projectId`, `title`, `body`, timestamps |
| Release | `id`, `projectId`, `version`, timestamps |
| Prerelease | `id`, `projectId`, `releaseId`, `kind`, `version`, timestamps |
| Activity event | `id`, `projectId`, `entityType`, `entityId`, `type`, `at` |
| Cheat entry | `id`, `packId`, `name`, `syntax` |

Everything else is optional or has a default.

### 7.2 Permitted values

| Field | Values |
| --- | --- |
| `Task.status` | `todo`, `in_progress`, `completed` |
| `Task.priority` | `low`, `normal`, `high`, `critical` (sort rank: critical 0 … low 3) |
| `Project.type` | `cli_tool`, `web_app`, `desktop_app`, `programming_language`, `operating_system`, `library`, `game_engine`, `custom` |
| `Note.type` | `general`, `technical_decision`, `problem_solution`, `research`, `idea`, `release_note` |
| `Release.status` / `Prerelease.status` | `planned`, `in_development`, `testing`, `released`, `cancelled` |
| `Prerelease.kind` | `alpha`, `beta`, `rc` |
| `Lesson.status` | `not_started`, `in_progress`, `complete`, `needs_review` |
| `LearningSession.outcome` | `complete`, `in_progress`, `needs_review` |
| `Lesson.confidence`, `confidenceAfter` | integer 1–5 |
| `Lesson.estimatedMinutes` | integer ≥ 0 |
| `CheatPack.tab` | `pl`, `cli` |
| `CheatPack.layer` | `language`, `library`, `framework`, `tool` |
| `CheatEntry.section` | `core`, `stdlib` |

### 7.3 Defaults applied on creation

| Entity | Defaults set by the service |
| --- | --- |
| Task (`createTask`) | `status: 'todo'`, `priority: 'low'`, `tags: []`, `links: []`, `blocked: false`, `completedAt: null`, `order: max(order in project) + 1` |
| Project (`createProject`) | `archived: false`, `lastOpenedAt: null`, empty hidden/favorite lists, `settings.releaseChecklist` = localized default items |
| Note (`createNote`) | `type: 'general'`, `tags: []`, `links: []` |
| Release (`createRelease`) | `status: 'planned'`, checklist copied from `project.settings.releaseChecklist`, `releasedAt: null` (or now when created as `released`) |
| Prerelease (`addPrerelease`) | `status: 'planned'`; checklist copied from the parent release when requested (`done` reset to `false`, new item IDs) |
| Lesson (`addLesson`) | `status: 'not_started'`, `order: max + 1` |
| Milestone (`addMilestone`) | `order: max + 1` |

### 7.4 State rules and side effects

**Task status** (`updateTask`, the only place these rules live). Any status can change to any other; the side effects are:

| Change | Effect |
| --- | --- |
| any → `completed` | `completedAt = now`; `blocked = false` and `blockedReason` cleared; events `task.status_changed`, `task.completed` (plus `task.unblocked` if it was frozen) |
| `completed` → open | `completedAt = null` (the old `task.completed` event stays in history); events `task.status_changed`, `task.reopened` |
| `blocked` false → true | event `task.blocked` (only while the task is not completed) |
| `blocked` true → false | event `task.unblocked`, `blockedReason` cleared |
| `priority` changes | event `task.priority_changed` |
| any change | `updatedAt = now` |

A completed task can never be `blocked`.

**Release and prerelease status** (`updateRelease`, `updatePrerelease`):

- Becoming `released` sets `releasedAt = now` if it was empty.
- Moving to any other status sets `releasedAt = null`.
- Status never changes by itself. Completing tasks or checklist items does **not** publish a release.
- Changing a release's status writes `release.status_changed`.

**Learning** (`startSession`, `finishSession`):

- Starting a session creates a session row and sets the lesson to `in_progress`.
- Finishing a session stores `endedAt`, `summary`, `confidenceAfter`, `outcome`, and sets the lesson status from the outcome (`complete`, `needs_review` or `in_progress`) and updates `confidence`.
- **Lesson completion never changes any task.** Tasks linked to a lesson stay independent.

**Milestone status, progress, "active milestone", release task counts** are derived values; there is nothing to keep in sync.

### 7.5 Deleting data: what happens to related data

| Action | The record | Related data |
| --- | --- | --- |
| **Archive project** | `archived = true` | Nothing else changes |
| **Delete project** (`trashProject`) | Whole project **bundle** goes to `trash.payload`; every project row is removed (including activity) | Tasks/notes already in Trash from this project stay as separate trash rows |
| **Restore project** | Bundle rows are written back | Fails if a project with that ID already exists |
| **Permanently delete project** (`purgeFromTrash`) | Trash row removed | A snapshot (`permanent-delete`) is taken first; all trash rows of that project are removed |
| **Delete task** (`trashTask`) | Row moved into `trash.payload`, removed from `tasks` | `Note.taskId` may now **dangle** (tolerated); activity events are kept |
| **Restore task** | Row written back | Fails if the project is not present; `milestoneId`, `lessonId`, `releaseId` are cleared if their targets no longer exist |
| **Delete note** | Same trash mechanism as tasks | Restore clears dangling links to missing task/lesson/milestone/release |
| **Delete milestone** | Row removed | `Task.milestoneId`, `Note.milestoneId`, `Release.milestoneId` set to `null`. **Tasks are kept** |
| **Delete lesson** | Row removed | Its sessions are deleted; `Task.lessonId` and `Note.lessonId` set to `null`. **Tasks are kept** |
| **Delete release** | Row removed | Its prereleases are deleted; `Task.releaseId` and `Note.releaseId` set to `null`. **Tasks are kept** |
| **Delete prerelease** | Row removed | Nothing else |
| **Roadmap Replace** | Milestones not in the file are deleted | Links to them cleared; tasks that were on the old roadmap and are not in the file move to **Trash** |
| **Learning Replace** | Lessons not in the file are deleted | Their sessions deleted; task/note links cleared |
| **Delete custom cheat entry** | Row removed | Stale IDs in `hiddenEntryIds`/`favoriteEntryIds` are harmless |
| **Remove an imported pack** | Pack and its shared entries removed | The pack ID is removed from every `Project.packIds`; custom entries keep their `packId` |

General principle: **unlinking is preferred over cascading deletion** for user work (tasks, notes). Only data that cannot exist without its parent (sessions without a lesson, prereleases without a release) is deleted with it.

### 7.6 Counting and visibility rules

- Trashed tasks and notes are *not in their tables*, so every active view, progress figure and count excludes them automatically.
- "Open" means `status !== 'completed'`. "Overdue" means open and `dueDate < today` (device-local date). "Frozen" counts only open tasks with `blocked = true`.

---

## 8. Moving data: export, import, copy, snapshots

### Project bundle

The unit of movement is the **project bundle** (`ProjectBundle`): the `project` row plus arrays `tasks`, `roadmaps`, `milestones`, `learningPlans`, `lessons`, `sessions`, `notes`, `releases`, `prereleases`, `activity`, `customEntries`. (`sessions` come from `learningSessions`; `customEntries` are the `cheatsheetEntries` rows with that `projectId`.) Trash, snapshots and `meta` are **not** exported.

### Import modes (`applyBackup`, all inside one transaction)

| Mode | Behavior |
| --- | --- |
| **Create copy** | `remapBundle`: every record gets a new UUID and every reference is rewritten. The copy is named like the original (with a "copy" suffix if that name exists). Activity events are remapped too |
| **Merge** | If the project ID exists: new records are added; for **existing IDs** the local record is kept and only *plan fields* are refreshed: tasks `title, description, priority, dueDate, tags`; milestones `title, description, targetDate, order`; lessons `title, topics, resources, exercises, estimatedMinutes, order`; releases `name, description, plannedDate`. Status, notes, completion dates, links and history stay as they are locally. If the project does not exist it is inserted |
| **Replace** | If the project exists: a snapshot is created **first** (failure aborts everything), the project's rows are deleted, then the bundle is inserted. If it does not exist it is simply inserted |

Merge and Replace first reject records whose ID already belongs to *another* project ("use Create copy").

### Roadmap and learning-plan imports

Same ideas on a smaller scale (`computeChanges` is shared by preview and apply):

- **Merge**: matching task/lesson IDs keep their progress (status, `completedAt`, notes, sessions, links); new IDs are new records even if titles match.
- **Replace**: snapshot first; the file becomes the roadmap/plan. Removed roadmap tasks go to Trash; removed lessons are deleted with their sessions.
- IDs from a file that collide with another project's records are replaced by new UUIDs and reported in the preview.

### Other movements

| Operation | Mechanism |
| --- | --- |
| Duplicate a project (wizard) | `remapBundle` of the source project, activity history not carried over |
| Restore a snapshot | `applyBackup(..., 'replace')` with the snapshot's bundle (so it snapshots the current state first) |
| Restore from Trash | `restoreFromTrash` (see §7.5) |
| Seed the local demo | `applyBackup(..., 'merge')` once; "Restore demo" uses Create copy |

---

## 9. File formats

All files carry `schemaVersion: 1`.

**Backup / project file** (`backupSchema`)

```jsonc
{
  "app": "code-atlas",
  "schemaVersion": 1,
  "kind": "backup",              // or "project"
  "exportedAt": "2026-12-12T10:00:00.000Z",
  "projects": [ /* ProjectBundle[] */ ],
  "packs": [ /* user-imported PackFile[] */ ],
  "globalFavoriteEntryIds": []
}
```

**Roadmap file** (`roadmapFileSchema`): `{ schemaVersion, roadmap: { title, description? }, milestones: [{ id, title, description?, targetDate?, tasks: [{ id, title, description?, status?, priority?, dueDate?, tags?, note?, blocked?, blockedReason? }] }] }`. IDs must be unique in the file. Missing `status` becomes `todo`, missing `priority` becomes `normal`. CSV files are converted to this structure before validation.

**Learning plan file** (`learningPlanFileSchema`): `{ schemaVersion, plan: { title, description? }, lessons: [{ id, title, topics, status?, resources, exercises, notes?, confidence?, estimatedMinutes?, linkedTaskIds }] }`. `linkedTaskIds` that do not exist in the project are skipped with a warning.

**Cheat sheet pack file** (`packFileSchema`): `{ schemaVersion, id, tab, name, language?, layer, version, description?, entries: [...] }` with at least one entry. Entry fields match §3.12 without `packId`, `projectId`, `custom` and `copyOf`.

The field names `blocked` and `blockedReason` keep their names in all files even though the UI calls the state "Frozen".

---

## 10. Evolving the model

**Adding an optional field** (the common case)

1. Add it to the Zod schema as optional or with a default.
2. Treat "missing" as the default in service and UI code (old rows are not re-validated).
3. Run `npm run schemas` and commit the regenerated files; update the format guide if the field appears in a file format.
4. No Dexie version bump is needed unless you want to *query* by the field.

**Adding an index or table**

```ts
this.version(2).stores({ tasks: 'id, projectId, status, milestoneId, lessonId, releaseId, dueDate, myNewField' })
  .upgrade(async (tx) => { /* optional backfill */ })
```

Never edit `version(1)`. Add the new table to `bundleTables()` in `bundle.ts` if it holds project data, so export, copy, trash and delete include it.

**Changing meaning or removing a field** is a breaking change for backups. Bump `SCHEMA_VERSION`, keep reading the old version (a migration step in the import path), and document it in the changelog.

**Renaming for display only** (as with *blocked → Frozen*) belongs in translations. Do not rename stored fields.

**Checklist for a new entity**

- [ ] Zod schema and exported type in `src/domain/schemas.ts`
- [ ] Dexie table (+ indexes) and a service with transactions in `src/db/`
- [ ] Add it to the project bundle (`BUNDLE_KEYS`, `bundleTables`, `projectBundleSchema`) with any reference fields in `REF_FIELDS` / `REF_TARGET`
- [ ] Decide cascade behavior on delete and write it down in §7.5
- [ ] Trash support if users can delete it
- [ ] Tests: lifecycle rules, export/import round trip, copy remapping, invalid input leaves data unchanged
