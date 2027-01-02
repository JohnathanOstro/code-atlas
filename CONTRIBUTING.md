# Contributing

Thanks for your interest in Code Atlas. This is a small, solo-maintained project, so contributions are welcome but kept deliberately simple.

## Setup

```bash
git clone https://github.com/JohnathanOstro/code-atlas.git
cd code-atlas
npm install
npm run dev
```

Node.js 20.19 or newer is required.

## Project documentation

Before making changes, consult the relevant documentation:

- [Architecture](docs/ARCHITECTURE.md) — application structure, component responsibilities and data flow.
- [Data Model](docs/DATA_MODEL.md) — data structures, relationships and persistence rules.
- [Keyboard Shortcuts](docs/KEYBOARD_SHORTCUTS.md) — supported keyboard interactions and accessibility behavior.

When changing existing behavior or introducing new features, keep the documentation consistent with the implementation. Update the relevant document when your changes affect architecture, data structures or keyboard interactions.

## Before you open a pull request

Run the project's checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e        # requires browser installation
```

Install the Playwright browsers once with:

```bash
npm run test:e2e:install
```

You can run a single browser with:

```bash
npm run test:e2e -- --project=firefox
```

The smoke tests always use an empty browser profile and ignore any local demo data.

Keep changes focused: one idea per commit and per pull request, with a clear message that says what changed and why.

## Ground rules

- **Local-first.** Do not add a backend, accounts, cloud sync, analytics, GitHub API access or runtime font loading. User data never leaves the browser.
- **One canonical task.** Kanban, Roadmap, Learning and Releases all work on the same task record. Never copy task data into another structure; link by ID.
- **Dates.** Due, target and planned dates are date-only `YYYY-MM-DD` strings and are never converted to UTC. Activity timestamps are ISO UTC. Always show them through `formatDate` and `formatDateTime` in `src/lib/dates.ts`, so they follow the selected locale. Pick dates with the `DatePicker` component (not `<input type="date">`), which knows each language's first day of the week and weekend; set them in `src/i18n/locales.ts` when adding a language.
- **Change data through `src/db/`.** Services there enforce task rules, write activity events and keep imports atomic. UI code should not write to Dexie tables directly for those entities.
- **Imports must be atomic.** Validate first, preview, snapshot before Replace, and leave existing data unchanged on failure.
- **Never execute cheat sheet commands.** They are displayed and copied only.
- **Localization.** Every user-facing string goes through i18next. Add each key to `src/i18n/en/` and every supported locale folder (`he`, `ar`, `de`, `fr`, `it`, `es`, `ru`). Tests check that all locales have the same keys and placeholders. English (UK) only overrides spelling in `src/i18n/en-GB/`. Avoid sentences that depend on plural forms; prefer the "Label: {{count}}" form. Use logical CSS properties (`ms-*`, `pe-*`, `border-s`, …) so RTL works, and keep code, commands, URLs, IDs and JSON left-to-right.
- **Accessibility.** Everything must work with the keyboard, keep a visible focus ring, and never rely on color alone. Flags are decorative only.
- **Schemas.** After changing a Zod schema in `src/domain/schemas.ts`, run `npm run schemas` and commit the regenerated files in `schemas/`.

### Adding or improving a language

When adding a new language:

1. **Register the locale**
   - Add the language identifier to `LocaleId` and register it in `src/i18n/locales.ts`.
   - Include its language code, `Intl` locale identifier, text direction, first day of the week, weekend days, native name and flag.
   - Add the language's flag asset and import it where the other flags are registered.

2. **Add translation files**
   - Create `src/i18n/<id>/` by copying the files from `src/i18n/en/`.
   - Translate every value in all translation files.
   - Register the new translation files in `src/i18n/index.ts`.
   - Keep all translation keys and `{{placeholders}}` identical to English. Do not remove or rename keys.

3. **Review the translations**
   - Keep product names, brand names, programming terms and other intentionally untranslated strings consistent.
   - Check for leftover English text. If a string is intentionally identical to English, add its key to the appropriate `SAME_AS_ENGLISH` list in the i18n tests.
   - For right-to-left languages, check mixed-direction text such as numbers, code, URLs and commands.

4. **Test the language**
   - Run `npm test` and fix any translation or locale-related failures.
   - Check the language selector, date picker, navigation and other main UI areas.
   - Verify text direction, layout, text wrapping and keyboard navigation.
   - Fixes to existing translations are welcome too; please mention if you are a native speaker.

### Adding a Cheat Sheet Pack

Cheat sheet packs are stored as JSON files in `src/content/packs/`.

When adding a new premade pack, follow these steps:

1. **Create the pack file**
   - Add a new JSON file under `src/content/packs/`.
   - Follow the structure of existing packs.
   - Make sure the pack conforms to `schemas/cheatsheet-pack.schema.json`.

2. **Register the pack**
   - Open `src/db/cheatsheet.ts`.
   - Import the new JSON file alongside the existing pack imports.
   - Add the imported pack to the `PREMADE_PACKS` array.

3. **Validate the pack**
   - Run `npm run schemas` to validate the pack data.
   - Run the project's other relevant checks.

4. **Test the pack in the application**
   - Verify that the pack appears in the Cheat Sheets section.
   - Check that its entries, categories, search, and documentation links work correctly.
  
5. **Update the pack version**
   - Whenever you modify the contents of an existing premade pack, increment its `version` field in the JSON file.
   - The application uses this version to determine whether a stored pack in IndexedDB needs to be updated. Without a version increment, existing users may continue seeing outdated pack data.

**Important:** Adding a JSON file to `src/content/packs/` alone is not sufficient. The pack must also be imported and registered in `PREMADE_PACKS` in order to appear in the application.

## Tests

Add focused tests next to the code they cover (`*.test.ts` / `*.test.tsx`). Database tests run against `fake-indexeddb`; see `src/test/helpers.ts`. Browser-level smoke tests live in `e2e/` (Playwright).

For focused unit tests, use:

```bash
npx vitest run path/to/file.test.ts
```

## Personal data

Never commit exported backups, browser data, `.env` files or demo data. The folders and patterns listed in `.gitignore` (`demo-data/`, `.local-seed/`, `backups/`, `exports/`, `*.local.json`) exist for this reason.

## Pull Requests

Before submitting a pull request:

- Make sure the changes are focused and related to the stated purpose.
- Run the relevant checks and make sure they pass.
- Provide a clear description of what changed and why.
- Include screenshots or recordings when they help demonstrate UI changes.
- Mention any relevant testing performed and any known limitations.

Keep pull requests easy to review. Avoid combining unrelated features, fixes or refactoring into one pull request.

## Releases

Releases are tagged (`v0.1.0`, …) and GitHub Releases are created from tags with concise notes. Update `CHANGELOG.md` with every user-visible change.