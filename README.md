<div align="center">

  <!-- Logo -->
  <img src="public/favicon.svg" width="120" alt="Code Atlas Logo">

  <!-- Title -->
  <h1>Code Atlas</h1>

  <!-- Tagline -->
  <h3>Plan. Organize. Build. Track.</h3>

  <!-- Description -->
  <p>
    A local-first workspace for independent developers.
    <br>
    Plan projects, structure your learning, and track your development journey.
  </p>

  <br>

  <!-- Technology Badges -->
<img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite">

<br><br>

<!-- Project Badges -->
<img src="https://img.shields.io/badge/Local--First-181717?style=flat-square" alt="Local First">

<a href="LICENSE">
  <img src="https://img.shields.io/github/license/JohnathanOstro/code-atlas?style=flat-square" alt="License">
</a>

<img src="https://img.shields.io/badge/Contributions-Welcome-brightgreen?style=flat-square" alt="Contributions Welcome">

<br><br>

<!-- Repository Badges -->
<img src="https://img.shields.io/github/actions/workflow/status/JohnathanOstro/code-atlas/ci.yml?style=flat-square&logo=github&logoColor=white" alt="CI Status">

<a href="https://github.com/JohnathanOstro/code-atlas/stargazers">
  <img src="https://img.shields.io/github/stars/JohnathanOstro/code-atlas?style=flat-square&logo=github&logoColor=white" alt="GitHub Stars">
</a>

<a href="https://github.com/JohnathanOstro/code-atlas/forks">
  <img src="https://img.shields.io/github/forks/JohnathanOstro/code-atlas?style=flat-square&logo=github&logoColor=white" alt="GitHub Forks">
</a>

<a href="https://github.com/JohnathanOstro/code-atlas/issues">
  <img src="https://img.shields.io/github/issues/JohnathanOstro/code-atlas?style=flat-square&logo=github&logoColor=white" alt="Open Issues">
</a>

  <br><br>

<!-- README Navigation -->
<div align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="docs/ARCHITECTURE.md">Documentation</a> ·
  <a href="#setup">Installation</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a> ·
  <a href="#license">License</a>
</div>

<br>

<!-- GitHub Links -->
<div align="center">
  <a href="https://github.com/JohnathanOstro/code-atlas/issues">Issues</a> ·
  <a href="https://github.com/JohnathanOstro/code-atlas/pulls">Pull Requests</a> ·
  <a href="https://github.com/JohnathanOstro/code-atlas/releases">Releases</a>
</div>

  <br><br>

  <!-- Hero Image -->
  <img src="docs/screenshots/dashboard.png" width="95%" alt="Code Atlas Dashboard">

  <sub>Organize your projects, learning and progress in one place.</sub>
  <sub>
  Code Atlas is <b>not</b> a code editor or a teaching platform. Learning happens independently; Code Atlas helps you organize your plans, progress and notes. All data stays in your browser, on your device.
  </sub>
</div>

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/board.png" width="100%" alt="Kanban Board">
      <br>
      <strong>Kanban Board</strong>
      <br>
      <sub>Manage tasks and track development progress.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/roadmap.png" width="100%" alt="Roadmap Timeline">
      <br>
      <strong>Roadmap</strong>
      <br>
      <sub>Plan milestones and visualize project timelines.</sub>
    </td>
  </tr>

  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/learning.png" width="100%" alt="Learning Plan">
      <br>
      <strong>Learning Plan</strong>
      <br>
      <sub>Organize lessons, resources and study progress.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/cheatsheet.png" width="100%" alt="Cheat Sheets">
      <br>
      <strong>Cheat Sheets</strong>
      <br>
      <sub>Quick access to programming and CLI references.</sub>
    </td>
  </tr>

  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/roadmap-hebrew-light.png" width="100%" alt="Hebrew Interface">
      <br>
      <strong>Localization</strong>
      <br>
      <sub>RTL support and multiple interface languages.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dashboard.png" width="100%" alt="Dashboard">
      <br>
      <strong>Dashboard</strong>
      <br>
      <sub>A centralized overview of your projects.</sub>
    </td>
  </tr>
</table>

<p align="center">
  <sub>All screenshots use a generic sample project.</sub>
</p>

---

## Features

- **Projects** – a project sidebar, archive, trash, a six-step creation wizard with draft preservation, icons (upload, initials, bundled built-in icons or a generated default), and per-project settings. Every project is fully independent.
- **Tasks** – one canonical task shared by the Kanban board, Roadmap, Learning plan and Releases. Three Kanban columns (To do, In progress, Completed) with drag and drop **and** keyboard controls, priorities sorted inside each column, frozen state, overdue indicator, tags, links, notes, activity history, filters and sorting.
- **Roadmap** – milestones and tasks in Timeline and Table views. Create by hand, import JSON or CSV, or apply a premade template. Imports are validated and previewed; **Merge** preserves existing progress, **Replace** takes a local snapshot first.
- **Learning** – a numbered lesson plan with topics, resources, exercises, confidence, estimates and study sessions (start and finish). Import and export as JSON.
- **Notes** – typed notes (technical decision, problem and solution, research, idea, …) with automatic local saving.
- **Releases** – versions with status, planned date, checklist, linked tasks and Alpha / Beta / Release Candidate prereleases. Completing tasks never publishes a release by itself.
- **Cheat sheets** – searchable packs for programming languages and command-line tools (see [Cheat sheet packs](#cheat-sheet-packs)). Commands are displayed and copied, **never executed**; dangerous ones are clearly marked. Per-project packs, hidden entries, favorites and custom entries.
- **Global search** – `Ctrl+K` (Windows/Linux) or `Cmd+K` (macOS) searches projects, tasks, roadmaps, lessons, notes, releases and cheat sheet entries.
- **Eight interface locales** with immediate RTL/LTR switching and locale-aware dates (see [Languages](#languages-and-dates)). Code, commands, URLs, IDs and JSON always stay left-to-right.
- **Accessible, desktop-first** – keyboard operable, visible focus, accessible dialogs and menus, reduced-motion support, and a complete dark (default) and light theme (the *Graphite Blue* design system).

## Languages and dates

Choose the interface language from the menu in the header (or in Settings). The change applies immediately, without reloading, and is remembered on this device.

| Language | Code | Locale used for dates |
| --- | --- | --- |
| עברית | `he` | `he-IL` |
| العربية | `ar` | `ar-SA` (Gregorian calendar, Latin digits) |
| English (US) | `en-US` | `en-US` |
| English (UK) | `en-GB` | `en-GB` |
| Deutsch | `de` | `de-DE` |
| Français | `fr` | `fr-FR` |
| Italiano | `it` | `it-IT` |
| Español | `es` | `es-ES` |

Identifiers follow ISO 639-1 (language), ISO 3166-1 alpha-2 (region) and BCP 47 (combined). A region is only part of the identifier where a regional variant is needed. The flags in the menu are bundled SVG images and are purely decorative; the language name is the label.

**Fonts:** Inter for Latin text, Heebo for Hebrew,
Noto Sans Arabic for Arabic, and JetBrains Mono for code,
commands, URLs, IDs and JSON. All fonts are bundled with the application;
nothing is loaded from external font services.

**Dates and times**

- Calendar dates (task due dates, milestone target dates, planned release dates) are stored and exchanged as date-only `YYYY-MM-DD` values. They are never converted to UTC and never get a time.
- They are *displayed* in the selected locale's format. For example `2026-03-05` is shown as `03/05/2026` in English (US); as `05/03/2026` in English (UK), Français, Italiano, Español and العربية; and as `05.03.2026` in עברית and Deutsch.
- Activity timestamps are stored as full ISO UTC strings and displayed in the selected locale and your device's local time zone.
- "Due today" uses your device's local calendar date.

**Date picker.** Dates (due dates, milestone target dates, planned release dates) are chosen in Code Atlas's own calendar, not the browser's, so it can follow the interface language: the first day of the week and the weekend come from the language. The weekend is **Friday and Saturday in Hebrew** (and Arabic) and Saturday and Sunday in the other languages; the week starts on Sunday in English (US), Hebrew and Arabic and on Monday in English (UK), Deutsch, Français, Italiano and Español. The picker is fully keyboard operable (arrow keys, Page Up/Down, Home/End, Enter, Escape) and always stores plain `YYYY-MM-DD` values.

> The translations for the newer languages were prepared with AI assistance and have not yet been reviewed by native speakers. Corrections are very welcome as pull requests; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Cheat Sheet Packs

Code Atlas provides built-in cheat sheets that help developers quickly find useful programming references and keep commonly used information organized in one place.

- **Programming Languages:** Python, C/C++, C#, Bash and more.
- **Development Tools:** Git, Docker, Linux and more.

Each pack provides quick references for common syntax, commands, functions and workflows, with examples and documentation links.

Packs are stored as JSON files and can be selected per project. See [`src/content/packs/`](src/content/packs) for the available packs and [`CONTRIBUTING.md`](CONTRIBUTING.md) for instructions on adding new ones.

The C pack covers `stdio.h`, `stdlib.h`, `string.h`, `stdbool.h`, `stdint.h`, `stddef.h`, `time.h`, `math.h`, `ctype.h`, `assert.h` and `errno.h`, plus GCC and Clang commands. The C++ pack covers the common standard library headers (`iostream`, `string`, `vector`, `array`, `map`, `unordered_map`, `set`, `algorithm`, `filesystem`, `fstream`, `sstream`, `memory`, `thread`, `mutex`, `chrono`) and `g++` / `clang++` with `-I` and `-l`. Packs are plain JSON in [`src/content/packs/`](src/content/packs), validated against [`schemas/cheatsheet-pack.schema.json`](schemas/cheatsheet-pack.schema.json). Existing projects keep their current pack selection; add the new packs in Project Settings.

## Tech stack

React · TypeScript · Vite · Tailwind CSS · React Router · Dexie (IndexedDB) · Zod · dnd-kit · Lucide icons · i18next · Vitest and React Testing Library · Playwright.

## Supported browsers

Code Atlas only uses standard browser features (IndexedDB, `localStorage`, modern CSS and standard Web APIs).

| Browser | Status |
| --- | --- |
| Firefox | Supported, covered by the Playwright smoke tests |
| Chromium-based browsers (Chrome, Edge, …) | Supported, covered by the Playwright smoke tests |
| Safari / WebKit | Supported where practical; covered by the WebKit smoke tests in CI (reported, but a WebKit-only failure does not block a release) |

Private-browsing modes that disable IndexedDB are not supported: the app shows a clear message instead of starting.

## Prerequisites

- [Node.js](https://nodejs.org/) 20.19 or newer (22 recommended)
- npm (comes with Node.js)
- A current supported browser,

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
| `npm test` | Run the unit and component tests once (`npm run test:watch` to watch) |
| `npm run test:e2e:install` | Install the Playwright browsers (Chromium, Firefox, WebKit) once |
| `npm run test:e2e` | Run the cross-browser smoke tests (add `-- --project=firefox` for one browser) |
| `npm run build` | Type-check and create the production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run schemas` | Regenerate the JSON Schemas in `schemas/` from the Zod schemas |

### Tests

- **Unit and component tests (Vitest)** focus on failure-prone behavior: project creation and persistence after a reload, task creation, Kanban movement, completion and reopening, task consistency between Kanban and Roadmap, Trash and restore, JSON import in Merge / Replace / Create copy modes, project export and re-import without broken relationships, invalid Roadmap and Learning JSON leaving existing data unchanged, locale switching with RTL/LTR direction for all eight locales, translation completeness, the language menu's keyboard behavior, the date picker's weekend, first day and keyboard behavior, locale-specific date and time display, the new cheat sheet packs, and the optional backup reminder. They run against an in-memory IndexedDB (`fake-indexeddb`).
- **Playwright smoke tests** (`e2e/`) run against the production build in Chromium, Firefox and WebKit: startup, navigation, language switching, RTL/LTR direction, the Arabic font, locale-specific dates, project persistence across a reload and representative local-data interactions. They always start from an empty browser profile and ignore any local demo data.

CI (GitHub Actions) runs lint, type check, unit tests and the build, and then the smoke tests in each browser.

### Build

```bash
npm run build
```

The output in `dist/` is a static site that uses hash-based routing, so it can be served from any static host or opened through a local web server.

## Your data stays on your device

- All data (projects, tasks, roadmaps, milestones, learning plans, lessons, sessions, notes, releases, prereleases, cheat sheet packs, trash, activity and snapshots) is stored in **IndexedDB** in your browser.
- `localStorage` holds only small preferences: language, theme, motion preference, sidebar state and the last-opened project.
- There is no server, no account, no cloud sync, no GitHub API access and no analytics. A project's GitHub URL is stored as a plain link.
- Where the browser supports it, Code Atlas asks for **persistent storage** so the browser is less likely to remove your data when disk space is low. This is only a request and **not a backup**.
- **Clearing browser site data or the browser profile may erase everything.** Export a backup regularly. An optional, dismissible reminder appears on the Dashboard when you have never exported a backup or the last one is older than 30 days; you can snooze it or turn it off in Settings.

## Backup, import and snapshots

- **Settings → Export all data** creates a versioned JSON backup. **Project Settings → Export project** exports a single project.
- **Import** validates the file, shows a preview, and then lets you choose **Create copy** (new IDs), **Merge** (keeps local progress, notes, history and completion dates for matching IDs) or **Replace**.
- Imports are atomic: if validation or any write fails, existing data is unchanged.
- Before **Replace**, before a roadmap or learning-plan replacement and before permanently deleting a project, a local **snapshot** is created. If the snapshot cannot be created, nothing is replaced. The latest ten snapshots per project are kept and can be restored from Settings.
- Backups from earlier versions keep working: the file format and schema version are unchanged.

### Schemas, templates and documentation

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
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Application architecture and component responsibilities |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) | Data structures, relationships and persistence model |
| [`docs/KEYBOARD_SHORTCUTS.md`](docs/KEYBOARD_SHORTCUTS.md) | Keyboard shortcuts and accessible interactions |

The roadmap and learning-plan schemas, templates and format guides,
along with a copyable AI prompt for generating valid JSON,
are available in the app under **Settings → Roadmap and learning formats**.

## Local demo data (optional, never committed)

The repository contains no demo project. To get a local demo, export any project from the app and save it as `demo-data/<name>.local.json`. On the first local start Code Atlas imports it once; **Settings → Restore demo project** creates a fresh copy later. The `demo-data/` folder and `*.local.json` files are listed in `.gitignore`, and CI builds and the Playwright tests never include them.

## Project structure

```
src/
  components/   UI primitives, layout (including the language menu), task/project components
  content/      premade cheat sheet packs (JSON), roadmap templates, formats, catalogs
  db/           Dexie database and all data services (tasks, roadmap, import, trash, …)
  domain/       Zod schemas, types and pure helpers
  i18n/         locale registry and translations, one folder per locale
  lib/          small utilities, locale-aware dates, hooks, preferences
  pages/        route-level pages
e2e/            Playwright smoke tests
schemas/        JSON Schemas (generated from the Zod schemas)
templates/      roadmap and learning plan templates
docs/           architecture, data model, keyboard shortcuts, format guides and screenshots
```

## Known limitations

- Desktop-first: there is no dedicated mobile layout.
- Data lives in one browser profile. There is no sync between devices; use export and import to move data.
- Premade cheat sheet packs and roadmap templates are written in English only; the interface around them is available in all eight locales.
- The Arabic, German, French, Italian and Spanish translations have not been reviewed by native speakers yet.
- A task that cannot move forward is called **Frozen** in the interface. In files and backups the fields are still named `blocked` and `blockedReason`, so existing exports keep working.
- Each project has one roadmap and one learning plan.
- Release file uploads are intentionally not supported.
- Drag and drop has keyboard support and explicit move buttons. Pointer drag-and-drop itself is not covered by automated tests.
- WebKit on Linux (used in CI) only approximates Safari; test in real Safari before relying on it.
- The icon editor stores uploaded logos as local data (limit 1 MB).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Release history is in [CHANGELOG.md](CHANGELOG.md).

## License

MIT. See the [LICENSE](LICENSE) file.
