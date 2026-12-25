# Architecture

This document explains how Code Atlas is built, so you can understand the code before you change it. It covers the big picture, the folder structure, what each layer is responsible for, and how data moves between the screen and the database.

If you only have five minutes, read [The big picture](#1-the-big-picture), [The golden rules](#2-the-golden-rules) and [How data flows](#10-how-data-flows-between-the-ui-and-the-data-layer). For step-by-step changes, jump to [Recipes](#12-recipes-for-common-changes).

Contents

[Overview](##-architecture-overview)
1. [The big picture](#1-the-big-picture)
2. [The golden rules](#2-the-golden-rules)
3. [Repository layout](#3-repository-layout)
4. [Layers and their responsibilities](#4-layers-and-their-responsibilities)
5. [Startup and the React tree](#5-startup-and-the-react-tree)
6. [React and React Router in Code Atlas](#6-react-and-react-router-in-code-atlas)
7. [Dexie and IndexedDB](#7-dexie-and-indexeddb)
8. [The domain layer and Zod](#8-the-domain-layer-and-zod)
9. [i18next and localization](#9-i18next-and-localization)
10. [How data flows between the UI and the data layer](#10-how-data-flows-between-the-ui-and-the-data-layer)
11. [Cross-cutting concerns](#11-cross-cutting-concerns)
12. [Recipes for common changes](#12-recipes-for-common-changes)
13. [Pitfalls and conventions](#13-pitfalls-and-conventions)

---

## Architecture overview

The following diagram provides a high-level overview of
Code Atlas's architecture, including its main modules,
stores, and their relationships.

![Code Atlas architecture overview](architecture/code-atlas-overview.png)

> Note: This diagram was generated using [GitDiagram](https://gitdiagram.com/).
> It is intended as a visual overview. For authoritative
> architectural details, refer to the documentation below
> and the corresponding source code.

---

## 1. The big picture

Code Atlas is a **single-page application that runs entirely in the browser**. There is no backend, no account and no network call for user data. All data is stored in the browser's IndexedDB, and the interface reads from it live.

```
┌──────────────────────────────────────────────────────────────────────┐
│ Browser tab                                                          │
│                                                                      │
│  ┌──────────────────────────  UI layer  ───────────────────────────┐ │
│  │  pages/  ──uses──▶  components/  ──uses──▶  components/ui/      │ │
│  │  React + React Router + i18next (react-i18next) + Tailwind/CSS   │ │
│  └───────────▲───────────────────────────────┬──────────────────────┘ │
│   live reads │ (useLiveQuery hooks)          │ writes (function calls)│
│  ┌───────────┴───────────────────────────────▼──────────────────────┐ │
│  │  Data layer  src/db/   "services": all rules and transactions     │ │
│  │  tasks · roadmap · learning · releases · notes · trash · import   │ │
│  │  snapshots · cheatsheet · search · seed · persistence             │ │
│  └───────────┬──────────────────────────────────────┬───────────────┘ │
│              │ validates / types with               │ reads/writes    │
│  ┌───────────▼─────────────┐              ┌─────────▼──────────────┐  │
│  │ Domain  src/domain/     │              │ Dexie  src/db/db.ts    │  │
│  │ Zod schemas, pure rules │              │ over IndexedDB         │  │
│  └─────────────────────────┘              └────────────────────────┘  │
│                                                                      │
│  localStorage: only small preferences (language, theme, sidebar …)   │
└──────────────────────────────────────────────────────────────────────┘
```

The mental model in one paragraph: **the database is the single source of truth, the services are the only code that changes it, and React components simply subscribe to queries and call services.** When a service writes, Dexie notifies every live query that touches the changed tables, and the affected components re-render. There is no Redux-style store and no copy of the data in React state.

### Technology map

| Technology | What it does here | Where to look |
| --- | --- | --- |
| React 19 | UI components | `src/components/`, `src/pages/` |
| React Router (hash routing) | Pages, nested layouts, deep links | `src/App.tsx`, `src/pages/ProjectLayout.tsx` |
| Dexie + `dexie-react-hooks` | Typed IndexedDB access and live queries | `src/db/db.ts`, `src/lib/hooks.ts` |
| Zod | Data shapes, validation of imports, TypeScript types, JSON Schemas | `src/domain/schemas.ts` |
| i18next + react-i18next | Translations and language switching | `src/i18n/` |
| Tailwind CSS 4 + hand-written CSS | Layout utilities and the Graphite Blue design system | `src/index.css` |
| dnd-kit | Kanban drag and drop | `src/components/tasks/KanbanBoard.tsx` |
| Lucide | Icons (bundled, tree-shaken) | everywhere |
| Vite | Dev server and production build | `vite.config.ts` |
| Vitest + Testing Library | Unit and component tests | `src/**/*.test.ts(x)` |
| Playwright | Cross-browser smoke tests | `e2e/` |

---

## 2. The golden rules

These are the decisions that shape everything else. Breaking one usually breaks a guarantee the app makes to its users.

1. **Local-first, no network for user data.** No server, accounts, cloud sync, analytics, GitHub API or runtime font loading. User data never leaves the browser.
2. **IndexedDB is the source of truth.** Components never keep a second copy of entities in React state (forms hold *drafts* only, until saved).
3. **Services own the rules.** Completion dates, blocked/frozen state, activity events, atomic imports and snapshots live in `src/db/`. UI code calls services; it does not write entity tables directly.
4. **One canonical task.** A task is one row in `tasks`. Kanban, Roadmap, Learning and Releases show the same row and link to it by ID (`milestoneId`, `lessonId`, `releaseId`). Never copy task data into another structure.
5. **Validate at the edge.** Anything that comes from outside (imported files, restored snapshots) is checked with Zod before it is written. Data already in the database is trusted.
6. **Imports are atomic.** Validate → preview → apply inside one transaction. Replace takes a snapshot first, and if the snapshot cannot be created nothing is replaced.
7. **Deleting is two steps.** Records move to Trash first and can be restored. Permanent deletion happens only from Trash (a project gets a snapshot first).
8. **Dates are plain dates.** Due, target and planned dates are date-only `YYYY-MM-DD` strings, never converted to UTC. Activity timestamps are ISO UTC. Both are *displayed* through the locale-aware helpers in `src/lib/dates.ts`.
9. **Every string is translatable, every layout is direction-neutral.** All user-facing text goes through i18next; CSS uses logical properties so Hebrew and Arabic (RTL) work without special cases.
10. **Cheat sheet commands are displayed and copied, never executed.**

---

## 3. Repository layout

```
code-atlas/
├─ src/                  application source (see below)
├─ e2e/                  Playwright smoke tests (Chromium, Firefox, WebKit)
├─ schemas/              JSON Schema files, generated from the Zod schemas
├─ templates/            roadmap and learning-plan starter files
├─ docs/                 format guides, README screenshots, architure and data model docs
├─ scripts/              generate-schemas.ts (npm run schemas)
├─ public/               static assets (favicon)
├─ demo-data/            LOCAL ONLY, git-ignored: optional demo project file
├─ .github/              CI workflow, issue\PR templates and issue template config
├─ index.html            HTML shell + tiny inline script (see §9)
├─ vite.config.ts        build, `@/` alias, Vitest config
├─ playwright.config.ts  e2e projects and web server
├─ tsconfig.json         strict TypeScript, `@/*` → `src/*`
└─ eslint.config.js      flat ESLint config
```

### `src/`

```
src/
├─ main.tsx                 entry: fonts, CSS, i18n, initApp(), render <App/>
├─ App.tsx                  providers + the route table
├─ index.css                design tokens (CSS variables), component classes, RTL/motion rules
│
├─ pages/                   one component per route (+ layouts)
│   ├─ ProjectLayout.tsx        layout for /p/:projectId (tabs, task panel, context)
│   ├─ DashboardPage.tsx  OverviewPage.tsx  TasksPage.tsx  RoadmapPage.tsx
│   ├─ LearningPage.tsx   NotesPage.tsx     ReleasesPage.tsx
│   ├─ ProjectCheatSheetPage.tsx  GlobalCheatSheetPage.tsx
│   ├─ ProjectSettingsPage.tsx    SettingsPage.tsx    TrashPage.tsx
│   └─ NewProjectWizard.tsx
│
├─ components/
│   ├─ ui/                  generic building blocks, no app knowledge
│   │   Button · Modal · Feedback (toasts, confirm) · Bits (chips, fields, progress…) · DatePicker
│   ├─ layout/              AppShell · Sidebar · Header · SearchPalette · LanguageMenu
│   ├─ tasks/               KanbanBoard · TaskPanel · NewTaskDialog · TaskParts (TaskRow…)
│   └─ projects/            project-level pieces: ProjectContext · ImportDialog · IconEditor ·
│                           CheatSheetView · NoteDialog · ChecklistEditor · BackupReminder · …
│
├─ db/                      DATA LAYER: Dexie database + services (see §4 and §7)
│   ├─ db.ts                    schema, tables, getMeta/setMeta
│   ├─ tasks.ts  roadmap.ts  learning.ts  releases.ts  notes.ts  projects.ts
│   ├─ trash.ts  snapshots.ts  bundle.ts  importer.ts
│   ├─ cheatsheet.ts  search.ts  activity.ts  persistence.ts  seed.ts  init.ts
│
├─ domain/                  DOMAIN LAYER: no React, no Dexie
│   ├─ schemas.ts               Zod schemas, enums, inferred TypeScript types, file formats
│   └─ helpers.ts               pure functions: sorting, stats, roadmap view, release counts
│
├─ content/                 static data shipped with the app
│   ├─ packs/*.json             premade cheat sheet packs
│   ├─ roadmapTemplates.ts  techCatalog.ts  formats.ts  defaults.ts
│
├─ i18n/                    localization
│   ├─ index.ts                 i18next setup, direction handling, setLanguage
│   ├─ locales.ts               the locale registry (one entry per language)
│   └─ en/ en-GB/ he/ ar/ de/ fr/ it/ es/   translation files per locale
│
├─ lib/                     small framework-agnostic helpers
│   ├─ dates.ts                 date-only and timestamp formatting (Intl)
│   ├─ hooks.ts                 live-query hooks (useTasks, useProject, …)
│   ├─ prefs.tsx                theme / motion / sidebar preferences (React context)
│   ├─ validation.ts            Result type, readable Zod error messages
│   └─ utils.ts                 ids, CSV parser, downloads, clipboard, misc
│
└─ test/                    test setup (fake IndexedDB) and helpers
```

Tests live next to the code they cover (`*.test.ts`, `*.test.tsx`).

---

## 4. Layers and their responsibilities

Dependencies point **downwards**: a layer may use the layers below it, never above.

```
pages/                 ── route-level screens; compose components, call hooks and services
   │
components/            ── reusable UI; may call services for user actions
   │        ╲
lib/hooks.ts            ╲  ── live reads (Dexie live queries)
   │                     ╲
db/                    ── services: rules, transactions, import/export
   │        ╲
domain/                 content/  ── schemas & pure helpers │ static data
   │
lib/ · i18n/locales.ts ── utilities with no app knowledge
```

| Layer | Owns | Must not |
| --- | --- | --- |
| **`pages/`** | Route screens, page-level state (filters, selected item), wiring hooks to components | Contain business rules; talk to Dexie tables for entity changes |
| **`components/`** | Reusable UI, local UI state (open/closed, form drafts), accessibility behavior | Know about routes (except layout/navigation pieces); duplicate service logic |
| **`components/ui/`** | Buttons, dialogs, toasts, chips, date picker | Import from `db/` or `domain/` beyond simple types |
| **`lib/hooks.ts`** | Turning Dexie queries into React hooks | Write data |
| **`db/` (services)** | Every rule about changing data: task lifecycle, activity events, imports, trash, snapshots, release versions, pack installation | Import React or anything from `components/` or `pages/` |
| **`domain/`** | Shapes of data (Zod), TypeScript types, pure calculations | Import React, Dexie or anything from `db/` |
| **`content/`** | Static JSON/TS data (packs, templates, prompts) | Contain logic beyond building data |
| **`i18n/`** | Locale registry, translations, direction | Contain UI |
| **`lib/`** | Generic helpers (dates, ids, CSV, validation) | Know about specific features |

**Known exceptions (keep them small):**
- `content/defaults.ts` reads the active language from i18n to produce the default release checklist text, so `db/` indirectly depends on `i18n/`.
- `lib/dates.ts` imports `i18n/locales.ts` (the registry only, not React) to map a locale to its `Intl` tag.

---

## 5. Startup and the React tree

```
index.html ── inline script sets <html lang dir data-theme data-motion> before first paint
   │
main.tsx
   ├─ imports fonts (Inter, Heebo, Noto Sans Arabic, JetBrains Mono), index.css, i18n
   ├─ initApp()                                  src/db/init.ts
   │     ├─ db.open()
   │     ├─ ensurePremadePacks()                 installs/upgrades bundled cheat sheet packs
   │     ├─ seedDemoIfFirstRun()                 only if a local demo file exists
   │     └─ requestPersistentStorage()           optional, never blocks
   └─ render <App/>   (or a plain error screen if IndexedDB is unavailable)

<App/>
 └─ <PrefsProvider>          theme · reduced motion · sidebar (localStorage)
     └─ <FeedbackProvider>   toasts (useToast) and confirm dialogs (useConfirm)
         └─ <HashRouter>
             └─ <Routes> … <AppShell/> wraps every page
```

`AppShell` renders the sidebar, the header (with the language menu and global search button) and an `<Outlet/>` for the current page. It also owns the `Ctrl+K` / `Cmd+K` shortcut and the search palette.

Rendering is intentionally delayed until `initApp()` finishes, so pages never see a half-initialized database.

---

## 6. React and React Router in Code Atlas

### Routing

The app uses **`HashRouter`**, so URLs look like `#/p/<id>/tasks`. That makes the production build work on any static host (and from a plain file server) without server-side rewrites.

```
/                       DashboardPage
/archive                DashboardPage (archive view)
/new                    NewProjectWizard
/settings               SettingsPage
/cheatsheet             GlobalCheatSheetPage
/trash                  TrashPage
/p/:projectId           ProjectLayout  ← layout route, renders <Outlet/>
   index                OverviewPage
   roadmap              RoadmapPage
   tasks                TasksPage
   learning             LearningPage
   cheatsheet           ProjectCheatSheetPage
   notes                NotesPage
   releases             ReleasesPage
   settings             ProjectSettingsPage
*                       falls back to the dashboard
```

Two **layout routes** do the shared work:

- **`AppShell`** (wraps everything): sidebar, header, search palette.
- **`ProjectLayout`** (wraps `/p/:projectId/*`):
  - loads the project with `useProject(projectId)` and shows *not found* / loading states;
  - calls `touchProject` to record "last opened";
  - renders the section tabs (`NavLink`s);
  - mounts the **task side panel** and the **new-task dialog** once, so every project page can open them;
  - publishes a small context (`ProjectCtx`) with `{ project, openTask, openNewTask }`. Project pages read it through `useProjectCtx()`.

### The URL is part of the UI state

Selected or open items live in **query parameters**, not in component state. This gives deep links (global search results jump straight to an item), a working Back button, and state that survives a reload.

| Parameter | Used by | Meaning |
| --- | --- | --- |
| `?task=<id>` | `ProjectLayout` | open the task panel |
| `?note=<id>` | `NotesPage` | open a note |
| `?lesson=<id>` | `LearningPage`, `TasksPage` | selected lesson / lesson filter |
| `?release=<id>` | `ReleasesPage` | open a release |
| `?milestone=<id>` | `RoadmapPage` | scroll to and highlight a milestone |
| `?entry=<id>` | `CheatSheetView` | open a cheat sheet entry |

Pattern used everywhere: `useSearchParams()` with the *functional* updater so other parameters are preserved:

```tsx
setSp((prev) => {
  const next = new URLSearchParams(prev)
  id ? next.set('task', id) : next.delete('task')
  return next
})
```

### Components, context and providers

- **Function components and hooks only.** No class components.
- **Context is used sparingly**, for things that are genuinely app-wide or subtree-wide:
  - `PrefsProvider` (`lib/prefs.tsx`): theme, reduced motion, sidebar state;
  - `FeedbackProvider` (`components/ui/Feedback.tsx`): toasts and confirmations;
  - `ProjectCtx` (`components/projects/ProjectContext.tsx`): the current project and the two panel openers.
- **Server-style data is never put in context.** Pages and components fetch what they need with hooks (§10).
- **Local state** is for UI only: open/closed, selected tab, filter inputs, **form drafts**. A form copies values from the entity when it mounts, and calls a service when the user saves.

### Dialogs, panels and popups

- `components/ui/Modal.tsx` is the one accessible dialog. It renders through a portal, traps focus, closes on Escape, makes `#root` `inert` while open, and restores focus afterwards. The `side` variant is the slide-in panel used for tasks, notes and releases.
- Anything *inside* a modal that opens its own floating layer (the date picker) marks it with `data-popup`. The modal ignores keystrokes that originate there, so Escape closes the popup first and the dialog second.
- `Feedback.tsx` offers `useToast()` (with optional Undo action) and `useConfirm()` (a promise-based confirmation dialog).
- `ImportDialog` is a **generic** import flow. A page passes an `ImportStrategy` (`parse`, `preview`, `apply`, allowed `modes`) and the dialog handles file/paste input, validation errors, preview, mode choice, the Replace confirmation and toasts. The roadmap, learning plan, backup and cheat-sheet-pack imports all reuse it.

### Styling

- `index.css` defines the **design tokens** as CSS variables (dark default, `[data-theme='light']`), a small set of component classes (`.btn`, `.card`, `.chip`, `.input`, `.modal`, `.datepicker`, …) and the reduced-motion rules.
- Tailwind utilities handle layout and spacing. Colors come from the variables (`bg-surface`, `text-muted`, …).
- Use **logical properties** (`ms-*`, `pe-*`, `border-s`, `inset-inline-*`, `text-start`) so RTL works. For direction-specific icons use `rtl:-scale-x-100`.
- State is conveyed with text as well as color (priority labels, "Frozen" with an icon).

---

## 7. Dexie and IndexedDB

### The database

`src/db/db.ts` defines `AtlasDB extends Dexie` with typed tables (`EntityTable<T, 'id'>`) and a single exported instance, `db`.

| Table | Holds | Indexes |
| --- | --- | --- |
| `projects` | projects (settings, icon, pack selection, `archived`) | `id, lastOpenedAt, updatedAt` |
| `tasks` | the canonical tasks | `id, projectId, status, milestoneId, lessonId, releaseId, dueDate` |
| `roadmaps` | one roadmap per project | `id, projectId` |
| `milestones` | roadmap milestones | `id, projectId, roadmapId` |
| `learningPlans` / `lessons` / `learningSessions` | learning plan, lessons, study sessions | `projectId`, `planId`, `lessonId` |
| `notes` | notes | `id, projectId, updatedAt` |
| `releases` / `prereleases` | releases and prereleases (with checklists) | `projectId`, `releaseId` |
| `cheatsheetPacks` / `cheatsheetEntries` | premade, imported and custom cheat sheet content | `tab`; `packId, projectId` |
| `trash` | deleted projects, tasks and notes with their full payload | `projectId, kind, deletedAt` |
| `activity` | activity events (task status, priority, completion, …) | `projectId, entityId, at` |
| `snapshots` | local project snapshots (latest 10 per project) | `projectId, createdAt` |
| `meta` | small key/value flags (see below) | `key` |

Notes:

- **Every child record carries `projectId`.** That is what makes each project independent and makes export, copy and delete simple.
- **Booleans cannot be IndexedDB keys.** That is why `archived`, `blocked` and similar flags are *not* indexed and are filtered in memory. Don't add an index on a boolean; it silently matches nothing.
- IDs are UUIDs (`crypto.randomUUID`), except imported files that bring their own stable IDs (remapped if they collide with another project).

### `localStorage` vs `meta`

| Where | What |
| --- | --- |
| `localStorage` | Small preferences only: `ca.lang`, `ca.theme`, `ca.motion`, `ca.sidebar`, `ca.lastProject` |
| `meta` table | Larger or data-like flags: `favorites` (global cheat sheet favorites), `backupState` (last export, snooze), `demoSeeded`, `wizardDraft` |

### Reading: live queries

`src/lib/hooks.ts` wraps Dexie's `useLiveQuery`:

```ts
export const useTasks = (projectId: string) =>
  useRows(() => db.tasks.where('projectId').equals(projectId).toArray(), projectId)
```

A live query re-runs whenever a table it read from changes, in this tab or another. Hooks for lists default to `[]`; `useProjects()` returns `undefined` while loading and `useProject(id)` returns `undefined` (loading), `null` (not found) or the project.

### Writing: services and transactions

Services in `src/db/` change data, almost always inside a **transaction**:

```ts
return db.transaction('rw', db.tasks, db.activity, async () => {
  const cur = await db.tasks.get(id)
  // apply rules, write the row, write activity events
})
```

Rules of thumb:

- Use `db.transaction('rw', db.tables, …)` when a service touches many tables (imports, trash, snapshots). Nested transactions join the outer one, so services compose.
- A thrown error aborts the transaction and **rolls everything back**. That is how "failed writes leave existing data unchanged" is guaranteed.
- Do not `await` non-Dexie promises (timers, `fetch`) inside a transaction; it may auto-commit early.

### Bundles: how a project is moved around

`bundle.ts` defines a **project bundle**: the project row plus every row that belongs to it (tasks, roadmaps, milestones, lessons, notes, releases, activity, custom cheat entries, …). Bundles are the unit of export, import, copy, trash and snapshot:

- `exportProjectBundle(id)` collects the rows;
- `remapBundle(bundle)` gives every record a new ID and rewrites all references (Create copy);
- `findBrokenRelations(bundle)` verifies that every `lessonId`/`milestoneId`/`releaseId`/… points at something in the bundle;
- `insertBundle` / `deleteProjectRows` write and remove.

### Trash and snapshots

- **Trash** (`trash.ts`): deleting a task or note moves the whole record into the `trash` table (as `payload`) and removes it from its own table, so active views and progress counts never see it. A deleted project is stored as a bundle. Restoring puts the rows back; links to things that no longer exist are cleared.
- **Snapshots** (`snapshots.ts`): a full bundle copy taken before a Replace, a roadmap/learning replacement or a permanent project deletion. Only the latest ten per project are kept.

### Changing the schema (migrations)

The schema is `version(1)`. **Never edit an existing version.** To add a table or an index:

```ts
this.version(2).stores({ /* only the tables that change, or all of them */ }).upgrade(async (tx) => {
  // optional: backfill data
})
```

Adding a plain field to a record does *not* need a Dexie version (IndexedDB stores whole objects). It does need a Zod default so older backups still parse (§8), and service code must treat a missing value as the default, because rows read from Dexie are not re-validated.

### Tests use a fake IndexedDB

`src/test/setup.ts` loads `fake-indexeddb`, so services and hooks are tested for real. `src/test/helpers.ts` has `resetDb()` and `makeProject()`.

---

## 8. The domain layer and Zod

`src/domain/schemas.ts` is the **single definition of what data looks like**. One Zod schema is used for four things:

1. **TypeScript types**: `export type Task = z.infer<typeof taskSchema>`;
2. **Validation of anything imported** (backups, roadmaps, learning plans, packs) with readable error messages;
3. **JSON Schema files** in `schemas/` (`npm run schemas` runs `scripts/generate-schemas.ts`, which uses Zod's built-in generator);
4. **Defaults** (`.default([])`, `.prefault({})`) that let older files and backups keep working when a field is added.

### What is defined there

- **Enums and ordering**: task statuses, priorities (`PRIORITY_RANK`), project types, note types, release statuses, lesson statuses.
- **Entities**: `projectSchema`, `taskSchema`, `milestoneSchema`, `lessonSchema`, `noteSchema`, `releaseSchema`, `prereleaseSchema`, `activitySchema`, cheat sheet entries and packs.
- **Date types**: `dateOnly` (a real calendar date as `YYYY-MM-DD`) and `isoUtc` (a full UTC timestamp). Dates are validated but never converted.
- **File formats**: `roadmapFileSchema`, `learningPlanFileSchema`, `packFileSchema`, `projectBundleSchema` and `backupSchema` (with `schemaVersion: 1`). File schemas also enforce rules such as unique IDs inside a file.

### Validation helpers (`src/lib/validation.ts`)

```ts
type Result<T> = { ok: true; value: T; warnings: string[] } | { ok: false; errors: string[] }
validate(schema, raw)  // → Result
```

`formatIssues` turns Zod issues into messages that name the failing field and explain what was expected, for example `milestones[0] ("Setup").tasks[1] ("Add CI").dueDate: Expected a real calendar date in YYYY-MM-DD format…`. Parsers return `Result` instead of throwing, and the UI shows the error list without touching any data.

### `helpers.ts`: pure business calculations

No I/O, easy to test: `sortByPriority`, `taskStats`, `isOverdue`, `milestoneStatus`, `buildRoadmapView`, `activeMilestone`, `releaseCounts`, `checklistProgress`.

The **roadmap is a view, not a data structure**: `buildRoadmapView(milestones, tasks)` groups the canonical tasks by `milestoneId`. That is why editing a task anywhere updates the roadmap instantly.

### Frozen vs `blocked`

In the interface a stuck task is called **Frozen**. The stored fields are still `blocked` and `blockedReason`, and activity types are still `task.blocked` / `task.unblocked`, so existing backups and files keep working. Change wording in translations, not in data.

---

## 9. i18next and localization

### The locale registry

`src/i18n/locales.ts` is the **only place that knows which languages exist**. Each entry defines:

- `id` (BCP 47 such as `en-US`, `he`), `language` (ISO 639-1), optional `region` (ISO 3166-1);
- `intl`: the tag handed to `Intl` for dates and times (Arabic uses `ar-SA-u-ca-gregory-nu-latn` to get the Gregorian calendar and Latin digits);
- `dir` (`ltr`/`rtl`), `firstDay` and `weekend` (used by the date picker; Friday–Saturday for Hebrew and Arabic);
- the native language name, an optional regional `variant` label, and a bundled SVG `flag` (decorative only).

`normalizeLocale()` accepts legacy or regional values (`en`, `he-IL`, `ar-SA`) and maps them to a supported id.

### Translations

- One folder per locale: `src/i18n/<id>/*.ts`. Each file is `export default { 'key': 'text', … }`. `index.ts` merges all files in a folder with `import.meta.glob`, so adding a file needs no registration.
- **English (US) is the source of truth.** Every other locale must have exactly the same keys and the same `{{placeholders}}`. `en-GB` contains only spelling overrides and falls back to English (US).
- Keys are **flat strings** (`'task.moveTo'`), configured with `keySeparator: false` and a single `translation` namespace.
- There are **no plural-dependent sentences**. Count messages use a "Label: {{count}}" form so they stay correct in every language.
- Some keys are built dynamically (`` t(`status.${status}`) ``). The tests check that every enum value has a label in every locale.

### Using translations

```tsx
const { t, i18n } = useTranslation()
<Button>{t('task.add')}</Button>
{t('import.previewTasks', { added, updated, removed })}
```

Outside React (services, content) import the instance: `import i18n from '@/i18n'`. Keep that rare.

### What happens when the language changes

```
LanguageMenu → setLanguage(id)
   ├─ localStorage 'ca.lang' = id                    (survives reload)
   └─ i18n.changeLanguage(id)
        └─ 'languageChanged' → applyDirection(id)
              ├─ setActiveLocale(id)      used by lib/dates.ts when no locale is passed
              ├─ <html lang="…">          also drives the font stack in CSS
              └─ <html dir="rtl|ltr">     flips the whole layout
   react-i18next re-renders every useTranslation() consumer
```

`index.html` contains a tiny inline script that sets `lang`, `dir`, theme and motion from `localStorage` *before* React renders, to avoid a flash of the wrong direction.

### Dates and times

Always format through `src/lib/dates.ts`:

- `formatDate('2026-03-05')` for date-only values (formats as a UTC calendar date, so it never shifts with the time zone);
- `formatDateTime(isoUtc, locale?, timeZone?)` for activity timestamps (device time zone by default);
- `relativeTime`, `formatLocalDate`, `todayLocal()` ("today" is the device's local calendar date).

Never call `toLocaleDateString` directly. Never store a formatted date.

### Fonts and direction in CSS

Inter (Latin), Heebo (Hebrew), Noto Sans Arabic (Arabic) and JetBrains Mono (code) are bundled; `:root[lang^='he']` and `:root[lang^='ar']` switch the UI font. Code, commands, URLs, IDs and JSON always render left-to-right (`.code`, the `Code` component, `dir="ltr"` on inputs that hold such text).

---

## 10. How data flows between the UI and the data layer

### Reads: the database drives the screen

```
Component ──useTasks(projectId)──▶ useLiveQuery ──▶ db.tasks.where('projectId')…
     ▲                                                       │
     └──────────── re-render with new rows ◀── Dexie notifies when `tasks` changes
```

Components read through hooks in `lib/hooks.ts`. Derived values (progress, roadmap view, due today) are computed from those rows with `domain/helpers.ts`, usually inside `useMemo`.

### Writes: call a service, let the database notify

Example: **dragging a Kanban card to another column**

```
1. dnd-kit reports the drop            KanbanBoard.onDragEnd(active, over)
2. component calls the service         placeTask(taskId, status, overId)      db/tasks.ts
3. service opens one transaction       tasks + activity
     ├─ updateTask({ status }):  completedAt set/cleared, frozen state cleared on completion,
     │                           activity events written (status_changed, completed/reopened)
     └─ renumber `order` among tasks of the same column and priority
4. IndexedDB commits
5. Dexie notifies the live queries     useTasks(...) in Board, Overview, Roadmap, Tasks page
6. every affected component re-renders  — no manual refresh, no shared state to sync
```

Example: **importing a roadmap**

```
ImportDialog (choose file / paste)
  → strategy.parse(text)                 Zod validation → Result (errors listed, nothing written)
  → strategy.preview(parsed, mode)       read-only: computeChanges() → counts and warnings
  → user picks Merge or Replace          Replace asks for confirmation
  → strategy.apply(parsed, mode)         applyRoadmapImport(...)
       one transaction: [snapshot if Replace] → computeChanges() → write → activity events
  → toast on success; on any error the transaction rolls back and the DB is unchanged
```

`computeChanges()` is shared by *preview* and *apply*, so what you see in the preview is exactly what will happen.

Example: **deleting a task**

```
TaskPanel → trashTask(id)           db/trash.ts: move row into `trash`, delete from `tasks`
         → toast with Undo          Undo calls restoreFromTrash(trashId)
Active views update through live queries; Trash page lists the item;
permanent deletion is only offered there, after confirmation.
```

### Errors

Services throw `Error` (or return `Result` for parsers). Components catch around user actions and show `toast(message, { kind: 'error' })`. A failed write has already rolled back, so the UI just reports it.

### Forms

Forms keep a local draft (`useState`), validate required fields on submit, call a service, and close. Tasks use an explicit **Save** (so activity events are computed from one diff). Notes **autosave** after a short pause and flush when the panel closes. Both patterns call the same services.

---

## 11. Cross-cutting concerns

- **Activity events** (`db/activity.ts`): written by services (`task.created`, `task.status_changed`, `task.priority_changed`, `task.blocked`, `task.unblocked`, `task.completed`, `task.reopened`, release and lesson events). They are append-only and displayed through translated templates (`describeActivity` in `components/tasks/TaskParts.tsx`).
- **Global search** (`db/search.ts`): reads the relevant tables and filters in memory; results carry the URL (with the query parameters from §6) to navigate to.
- **Cheat sheet packs** (`db/cheatsheet.ts`, `content/packs/*.json`): premade packs are validated against `packFileSchema` and installed into IndexedDB on every start (`ensurePremadePacks`), which also delivers new packs to existing users. A project selects packs (`project.packIds`), hides entries and favorites per project, and edits via project-specific copies. Shared premade entries are never edited in place.
- **Seed data** (`db/seed.ts`): `import.meta.glob('../../demo-data/*.local.json')` picks up a local demo file *only if it exists*, so CI builds never contain it. Setting `VITE_DISABLE_DEMO=1` ignores it (the e2e tests do).
- **Persistence** (`db/persistence.ts`): requests persistent storage (not a backup) and implements the optional, snoozable backup reminder.
- **Accessibility**: keyboard operation everywhere, visible focus, `Modal` focus trap, menus and the date picker with proper ARIA roles and keyboard handling, reduced-motion support in CSS, text labels next to color.
- **Testing**:
  - *Unit/service tests* run services against fake IndexedDB;
  - *component tests* (Testing Library) cover keyboard behavior, direction, translations;
  - *Playwright* (`e2e/`) smoke-tests the production build in three browsers from an empty profile.
  - Commands: `npm test`, `npm run test:e2e`.
- **Build and CI**: `npm run build` type-checks (`tsc --noEmit`) then builds with Vite (`base: './'`). GitHub Actions runs lint, type check, unit tests, build, and the browser matrix.

---

## 12. Recipes for common changes

### Add a field to a task

1. Add it to `taskSchema` in `domain/schemas.ts` **with a default or as optional**, so old data and backups still parse.
2. If it has behavior or should be logged, handle it in `updateTask` (`db/tasks.ts`).
3. Add the control to `TaskPanel.tsx` (the form draft and the `updateTask` patch).
4. Add translation keys to **every** locale folder.
5. If it should be in roadmap files, extend `roadmapTaskInputSchema` and the import/export code in `db/roadmap.ts`.
6. Run `npm run schemas` and commit the changed files in `schemas/`; update the format guide in `docs/`.
7. Add or extend a test in `db/tasks.test.ts`.

Only add a Dexie index (a new `version(n)`) if you need to *query* by that field.

### Add a page

1. Create `src/pages/MyPage.tsx` (use `useProjectCtx()` if it is a project page).
2. Add a `<Route>` in `App.tsx`; for a project tab also add it to the `TABS` list in `ProjectLayout.tsx` and a `nav.*` translation key (plus the section label in `Header.tsx`).
3. Read data with hooks from `lib/hooks.ts` (add one if needed) and change data with services.

### Add a service

1. Put it in the right file under `src/db/` (or a new one).
2. Wrap multi-step changes in `db.transaction('rw', …)`; write activity events where users would expect history.
3. Return plain values; throw `Error` for failures.
4. Test it with `fake-indexeddb` (see existing `*.test.ts`).

### Add a translation key

1. Add `'my.key': 'English text'` to a file in `src/i18n/en/`.
2. Add the same key (same `{{placeholders}}`) to **every other** folder: `he`, `ar`, `de`, `fr`, `it`, `es`. (`en-GB` only if the spelling differs.)
3. Use `t('my.key')`. Run `npm test`; the parity tests list anything missing.

### Add a language

1. Add an entry to `LOCALES` in `src/i18n/locales.ts` (ids, `intl` tag, direction, `firstDay`, `weekend`, name, flag).
2. Add its folder to the `translations` map in `src/i18n/index.ts` (one `import.meta.glob` line).
3. Copy `src/i18n/en/` to the new folder and translate every value.
4. Run the tests. For an RTL language also check mixed-direction text by hand.

### Add a cheat sheet pack

1. Create `src/content/packs/<id>.json` following `schemas/cheatsheet-pack.schema.json`.
2. Import it and add it to `PREMADE_PACKS` in `db/cheatsheet.ts`; add the technology names that should suggest it to `STACK_PACKS`.
3. Mark destructive commands with `dangerous` and an explanation in `danger`.
4. Run `npm test` (pack tests validate every pack).

### Add a date field

Store it as `dateOnly` (`YYYY-MM-DD`) in Zod, edit it with `<DatePicker value onChange />` (not `<input type="date">`), and display it with `formatDate()`.

---

## 13. Pitfalls and conventions

- **Don't index booleans** in Dexie; filter them in memory.
- **Don't bypass services** for entity changes. Direct `db.tasks.put(...)` skips completion rules and activity events.
- **Rows from Dexie are not validated.** Only imported or restored data goes through Zod. Handle missing optional values in service and UI code.
- **Keep transactions synchronous in spirit**: only Dexie calls inside them.
- **Don't mutate query results.** Live query arrays are shared; copy before sorting (`[...rows].sort(...)`).
- **Don't format dates by hand** and don't store formatted dates.
- **Don't hard-code left/right.** Use logical CSS properties; keep code-like text LTR.
- **Don't concatenate translated pieces into sentences**; use one key with placeholders.
- **Dialogs must be `Modal`**, and floating layers inside dialogs need `data-popup`.
- **Imports always go through preview → apply** and must stay atomic.
- **Schema changes need `npm run schemas`** and a Zod default for backward compatibility.
- **Never commit demo or personal data** (`demo-data/`, `*.local.json`, exports, backups).
- **Path alias**: `@/` means `src/` in code, tests and the Vite config.

When in doubt, read a similar existing feature end to end (a page, its hooks, the service it calls, its test) and follow the same shape.
