# Technical Foundations

Build a desktop-first personal programming project management app using:

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Dexie with IndexedDB
- Zod
- dnd-kit
- Lucide icons
- i18next
- Vitest and React Testing Library

Use the existing project structure and dependencies when possible. Do not add a backend, accounts, remote database, cloud sync, GitHub API integration, analytics, or runtime web-font loading.

## Local data

Store projects, tasks, roadmaps, milestones, learning plans, lessons, learning sessions, notes, releases, prereleases, cheat sheet packs and entries, trash items, activity events, and snapshots in IndexedDB through Dexie.

Use localStorage only for small preferences such as language, theme, and last-opened project. Persist data across browser restarts. Explain in the UI that clearing browser site data or the browser profile may erase locally stored data.

Use stable IDs and creation/update timestamps. Include `schemaVersion` in JSON data that can be imported or exported. Store task due dates, milestone target dates, and planned release dates as date-only ISO strings (`YYYY-MM-DD`), without time or timezone. Store activity timestamps as full ISO UTC timestamps.

## Localization and accessibility

Support Hebrew and English throughout the interface. Hebrew uses RTL; English uses LTR. Update direction immediately when language changes. Keep code, commands, URLs, IDs, and JSON LTR in both languages.

Support keyboard navigation, visible focus, accessible dialogs, and reduced-motion preferences. The application is desktop-first; a mobile layout is not required.

## Privacy

All application data stays in the browser. Do not send user data to external services. Cheat sheet commands are displayed and copied only; never execute them.