# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

Planned for **v0.2.0**.

### Added

- **Cross-browser support and tests.** Playwright smoke tests for Chromium, Firefox and WebKit (startup, navigation, language switching, RTL/LTR, the Arabic font, locale-specific dates, project persistence and local-data interactions), run in CI. A `Supported browsers` section in the README.
- **Language selector.** An accessible menu with bundled SVG flags (decorative), the language name as the label, a region only for regional variants, full keyboard support, and immediate switching without reloading. The choice is stored with the existing small local settings.
- **Central locale registry.** Adding a language needs one registry entry and one translation folder. Locales use ISO 639-1, ISO 3166-1 alpha-2 and BCP 47 identifiers.
- **New interface languages:** Arabic (`ar`), English (UK) (`en-GB`), Deutsch (`de`), Français (`fr`), Italiano (`it`) and Español (`es`), next to Hebrew and English (US). Complete translation files, with direction switching for Arabic (RTL).
- **Noto Sans Arabic**, bundled locally and used only for Arabic text.
- **Locale-aware dates and times** through central helpers (`formatDate`, `formatDateTime`) based on `Intl.DateTimeFormat`, used everywhere dates are shown. Arabic uses the Gregorian calendar and Latin digits.
- **New cheat sheet packs:** C, C++, C# Language, .NET Base Class Library, .NET CLI, Docker, pip and uv. Pack suggestions in the new-project wizard know the new packs.
- **Persistent storage request** where the browser supports it (not a replacement for backups), with its status shown in Settings.
- **Optional backup reminder** on the Dashboard (never blocking, snoozable, can be turned off) and a "last full backup" line in Settings.
- Tests for all eight locales, translation completeness, the language menu, locale-specific dates and times, the new packs and the backup reminder.

### Changed

- Dates are now displayed in the selected locale's format instead of a fixed `DD/MM/YY`. Stored and imported dates are unchanged (`YYYY-MM-DD`), as are activity timestamps (ISO UTC).
- Count messages in the interface now use a "label: number" form so they stay grammatical in every language.
- The old stored language values `en` and `he` are migrated automatically to `en-US` and `he`.
- Dependencies updated to patched major versions (zod 4, i18next 27, react-i18next 18, vitest 5); JSON Schemas are now generated with Zod's built-in generator. `npm audit` reports no vulnerabilities.
- `baseUrl` removed from `tsconfig.json` (deprecated in TypeScript 7).
- Documentation: README, contributing guide and the roadmap and learning-plan format guides describe locales, date display, browsers and the new tests.

### Notes

- No change to entity IDs, relationships, import/export behavior, snapshots or schema versions. Existing v0.1.0 projects and backups remain usable.
- The Arabic, German, French, Italian and Spanish translations have not been reviewed by native speakers yet.

## [0.1.0] - 2026-12-12

### Added

- Local-first project management app: dashboard, project sidebar, archive, trash and a six-step new-project wizard.
- Shared canonical tasks with a three-column Kanban board (drag and drop plus keyboard controls), priorities, blocked state, overdue indicator, filters, sorting and activity history.
- Roadmap with Timeline and Table views, JSON/CSV import with preview, Merge and Replace, and premade templates.
- Learning plans with lessons, study sessions and JSON import/export.
- Notes with automatic local saving, and Releases with checklists and Alpha/Beta/Release Candidate prereleases.
- Cheat sheet packs for Python, Pillow, pytest and Git, with project-specific customization.
- Global search (`Ctrl+K` / `Cmd+K`).
- Hebrew and English interface with RTL/LTR support; dark and light themes; reduced-motion support.
- Versioned backup and project export/import with Create copy, Merge and Replace, local snapshots and storage usage.
- JSON Schemas, templates, format guides and an AI prompt for roadmap and learning-plan files.
- Automated tests, ESLint, TypeScript checks and a GitHub Actions CI workflow.

[Unreleased]: https://github.com/JohnathanOstro/code-atlas/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/JohnathanOstro/code-atlas/releases/tag/v0.1.0
