# code-atlas

A local-first platform for project management and learning tracking for independent software development.

Code Atlas helps one person plan, learn for, develop, track and release their own programming projects. It is **not** a coding IDE and **not** a teaching platform: studying happens outside the app, and Code Atlas keeps the plan, the progress and the notes in one calm place. Everything runs in your browser and stays on your device.

| | |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Kanban board](docs/screenshots/board.png) |
| ![Roadmap timeline](docs/screenshots/roadmap.png) | ![Learning plan](docs/screenshots/learning.png) |
| ![Cheat sheet](docs/screenshots/cheatsheet.png) | ![Hebrew, RTL, light theme](docs/screenshots/roadmap-hebrew-light.png) |

_Screenshots use a generic sample project._

## Features

- **Projects** – a project sidebar, archive, trash, a six-step creation wizard with draft preservation, icons (upload, initials, bundled built-in icons or a generated default), and per-project settings. Every project is fully independent.
- **Tasks** – one canonical task shared by the Kanban board, Roadmap, Learning plan and Releases. Three Kanban columns (To do, In progress, Completed) with drag and drop **and** keyboard controls, priorities sorted inside each column, blocked state, overdue indicator, tags, links, notes, activity history, filters and sorting.
- **Roadmap** – milestones and tasks in Timeline and Table views. Create by hand, import JSON or CSV, or apply a premade template. Imports are validated and previewed; **Merge** preserves existing progress, **Replace** takes a local snapshot first.
- **Learning** – a numbered lesson plan with topics, resources, exercises, confidence, estimates and study sessions (start and finish). Import and export as JSON.
- **Notes** – typed notes (technical decision, problem and solution, research, idea, …) with automatic local saving.
- **Releases** – versions with status, planned date, checklist, linked tasks and Alpha / Beta / Release Candidate prereleases. Completing tasks never publishes a release by itself.
- **Cheat sheets** – searchable packs for Python, Pillow, pytest and Git. Commands are displayed and copied, **never executed**; dangerous ones are clearly marked. Per-project packs, hidden entries, favorites and custom entries.
- **Global search** – `Ctrl+K` (Windows/Linux) or `Cmd+K` (macOS) searches projects, tasks, roadmaps, lessons, notes, releases and cheat sheet entries.
- **Hebrew and English** – the whole interface, with immediate RTL/LTR switching. Code, commands, URLs, IDs and JSON always stay left-to-right.
- **Accessible, desktop-first** – keyboard operable, visible focus, accessible dialogs, reduced-motion support, and a complete dark (default) and light theme (the *Graphite Blue* design system).

## Tech stack

React · TypeScript · Vite · Tailwind CSS · React Router · Dexie (IndexedDB) · Zod · dnd-kit · Lucide icons · i18next · Vitest and React Testing Library.

Fonts (Inter, Heebo, JetBrains Mono) are bundled with the app. Nothing is loaded from the network at runtime.

## Prerequisites

- [Node.js](https://nodejs.org/) 20.19 or newer (22 recommended)
- npm (comes with Node.js)
- A current Chromium-based browser, Firefox or Safari

## Setup

```bash
git clone https://github.com/JohnathanOstro/code-atlas.git
cd code-atlas
npm install
npm run dev
```

Open the address that Vite prints (by default <http://localhost:5173>).

## Development commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check with TypeScript |
| `npm test` | Run all tests once (`npm run test:watch` to watch) |
| `npm run build` | Type-check and create the production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run schemas` | Regenerate the JSON Schemas in `schemas/` from the Zod schemas |

### Tests

The suite focuses on failure-prone behavior: project creation and persistence after a reload, task creation, Kanban movement, completion and reopening, task consistency between Kanban and Roadmap, Trash and restore, JSON import in Merge / Replace / Create copy modes, project export and re-import without broken relationships, Hebrew/English switching with RTL/LTR direction, and invalid Roadmap and Learning JSON leaving existing data unchanged. Tests run against an in-memory IndexedDB (`fake-indexeddb`).

### Build

```bash
npm run build
```

The output in `dist/` is a static site that uses hash-based routing, so it can be served from any static host or opened through a local web server.

## Your data stays on your device

- All data (projects, tasks, roadmaps, milestones, learning plans, lessons, sessions, notes, releases, prereleases, cheat sheet packs, trash, activity and snapshots) is stored in **IndexedDB** in your browser.
- `localStorage` holds only small preferences: language, theme, motion preference, sidebar state and the last-opened project.
- There is no server, no account, no cloud sync, no GitHub API access and no analytics. A project's GitHub URL is stored as a plain link.
- **Clearing browser site data or the browser profile may erase everything.** Export a backup regularly.

## Backup, import and snapshots

- **Settings → Export all data** creates a versioned JSON backup. **Project Settings → Export project** exports a single project.
- **Import** validates the file, shows a preview, and then lets you choose **Create copy** (new IDs), **Merge** (keeps local progress, notes, history and completion dates for matching IDs) or **Replace**.
- Imports are atomic: if validation or any write fails, existing data is unchanged.
- Before **Replace**, before a roadmap or learning-plan replacement and before permanently deleting a project, a local **snapshot** is created. If the snapshot cannot be created, nothing is replaced. The latest ten snapshots per project are kept and can be restored from Settings.
- Dates such as due, target and planned dates are date-only (`YYYY-MM-DD`) and are never converted to UTC. Activity timestamps are ISO UTC and are shown in your local timezone.

### Schemas, templates and format guides

| File | Purpose |
| --- | --- |
| [`schemas/roadmap.schema.json`](schemas/roadmap.schema.json) | Roadmap import/export |
| [`schemas/learning-plan.schema.json`](schemas/learning-plan.schema.json) | Learning plan import/export |
| [`schemas/backup.schema.json`](schemas/backup.schema.json) | Full backups and project exports |
| [`schemas/cheatsheet-pack.schema.json`](schemas/cheatsheet-pack.schema.json) | Cheat sheet packs |
| [`templates/roadmap.template.json`](templates/roadmap.template.json) | Roadmap starter file |
| [`templates/learning-plan.template.json`](templates/learning-plan.template.json) | Learning plan starter file |
| [`docs/ROADMAP_FORMAT.md`](docs/ROADMAP_FORMAT.md) | Roadmap format guide |
| [`docs/LEARNING_PLAN_FORMAT.md`](docs/LEARNING_PLAN_FORMAT.md) | Learning plan format guide |

The same files, plus a copyable AI prompt for generating valid roadmap and learning-plan JSON, are available in the app under **Settings → Roadmap and learning formats**.

## Local demo data (optional, never committed)

The repository contains no demo project. To get a local demo, export any project from the app and save it as `demo-data/<name>.local.json`. On the first local start Code Atlas imports it once; **Settings → Restore demo project** creates a fresh copy later. The `demo-data/` folder and `*.local.json` files are listed in `.gitignore`, and CI builds never contain them.

## Project structure

```
src/
  components/   UI primitives, layout, task/project components
  content/      premade cheat sheet packs, roadmap templates, formats, catalogs
  db/           Dexie database and all data services (tasks, roadmap, import, trash, …)
  domain/       Zod schemas, types and pure helpers
  i18n/         English and Hebrew strings
  lib/          small utilities, dates, hooks, preferences
  pages/        route-level pages
schemas/        JSON Schemas (generated from the Zod schemas)
templates/      roadmap and learning plan templates
docs/           format guides and screenshots
```

## Known limitations

- Desktop-first: there is no dedicated mobile layout.
- Data lives in one browser profile. There is no sync between devices; use export and import to move data.
- Premade cheat sheet packs and roadmap templates are written in English only; the interface around them is bilingual.
- Each project has one roadmap and one learning plan.
- Release file uploads are intentionally not supported.
- Drag and drop has keyboard support and explicit move buttons. Pointer drag-and-drop itself is not covered by automated tests.
- The icon editor stores uploaded logos as local data (limit 1 MB).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Release history is in [CHANGELOG.md](CHANGELOG.md).

## License

MIT. See the [LICENSE](LICENSE) file.
