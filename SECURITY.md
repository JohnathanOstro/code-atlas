# Security policy

## Supported versions

Code Atlas is in early development. Security fixes are made on the latest version on the `main` branch.

## Reporting a vulnerability

Please **do not** open a public issue for security problems, and do not include sensitive details in public places.

Use GitHub's private vulnerability reporting instead:

1. Go to <https://github.com/JohnathanOstro/code-atlas/security/advisories/new>.
2. Describe the problem, the steps to reproduce it and its impact.

Please include the browser and version, and a minimal file if the problem involves an imported JSON or CSV file. Do not attach real personal data; use made-up sample data.

This is a one-person project, so replies are best-effort. You will get an acknowledgement as soon as possible, and the fix and any public disclosure will be coordinated with you.

## Scope notes

Code Atlas runs entirely in the browser and sends no data anywhere. The most relevant areas are the handling of imported files (JSON and CSV), rendering of user-provided text and links, and local data storage. Cheat sheet commands are only displayed and copied; the app never executes them.
