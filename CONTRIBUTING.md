# Contributing

Thanks for your interest in Code Atlas. This is a small, solo-maintained project, so contributions are welcome but kept deliberately simple.

## Setup

Clone the repository over HTTPS:

```bash
git clone https://github.com/JohnathanOstro/code-atlas.git
cd code-atlas
npm install
npm run dev
```

Or clone it over SSH (if you have an SSH key registered with GitHub):

```bash
git clone git@github.com:JohnathanOstro/code-atlas.git
cd code-atlas
npm install
npm run dev
```

To set up an SSH key, create one, add the public key to GitHub (Settings → SSH and GPG keys), and test the connection:

```bash
ssh-keygen -t ed25519 -C "you@example.com"
cat ~/.ssh/id_ed25519.pub
ssh -T git@github.com
```

Node.js 20.19 or newer is required.

## Ground rules

- **Local-first.** Do not add a backend, accounts, cloud sync, analytics, GitHub API access or runtime font loading. User data never leaves the browser.
- **One canonical task.** Kanban, Roadmap, Learning and Releases all work on the same task record. Never copy task data into another structure; link by ID.
- **Dates.** Due, target and planned dates are date-only `YYYY-MM-DD` strings and are never converted to UTC. Activity timestamps are ISO UTC.
- **Change data through `src/db/`.** Services there enforce task rules, write activity events and keep imports atomic. UI code should not write to Dexie tables directly for those entities.
- **Imports must be atomic.** Validate first, preview, snapshot before Replace, and leave existing data unchanged on failure.
- **Never execute cheat sheet commands.** They are displayed and copied only.
- **Localization.** Every user-facing string goes through i18next. Add each key to both `src/i18n/en/` and `src/i18n/he/`; a test checks that both languages have the same keys. Use logical CSS properties (`ms-*`, `pe-*`, `border-s`, …) so RTL works, and keep code, commands, URLs, IDs and JSON left-to-right.
- **Accessibility.** Everything must work with the keyboard, keep a visible focus ring, and never rely on color alone.
- **Schemas.** After changing a Zod schema in `src/domain/schemas.ts`, run `npm run schemas` and commit the regenerated files in `schemas/`.

## Tests

Add focused tests next to the code they cover (`*.test.ts` / `*.test.tsx`). Database tests run against `fake-indexeddb`; see `src/test/helpers.ts`.

## Personal data

Never commit exported backups, browser data, `.env` files or demo data. The folders and patterns listed in `.gitignore` (`demo-data/`, `.local-seed/`, `backups/`, `exports/`, `*.local.json`) exist for this reason.

## Releases

Releases are tagged (`v0.1.0`, …) and GitHub Releases are created from tags with concise notes. Update `CHANGELOG.md` with every user-visible change.
