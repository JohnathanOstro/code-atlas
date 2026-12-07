# GitHub Repository Readiness

The GitHub repository already exists and uses the MIT license. Do not create or modify the license file.

Prepare the existing repository for public development. Do not publish, push, or create releases unless explicitly asked.

Include or update:

- `README.md` in English with the purpose, features, screenshots, prerequisites, setup, development commands, tests, build instructions, local-only data behavior, backup/import information, and known limitations.
- `.gitignore` for dependencies, build output, local environment files, logs, test coverage, and exported personal data or backups. also add to it: # Local demo and personal application data
.local-seed/
demo-data/
*.local.json
backups/
exports/
- `CHANGELOG.md` for release history.
- `CONTRIBUTING.md` with setup, test, and contribution guidance.
- `SECURITY.md` explaining how to report security issues without exposing sensitive details publicly.
- GitHub Actions CI workflow that runs linting, type checking, tests, and the production build on pushes and pull requests.
- Issue templates for bug reports and feature requests.

Never commit secrets, personal backups, browser data, generated build output, or `.env` files. If environment variables become necessary, provide `.env.example` with placeholder values only.

Do not commit the local `steg` demo data or any personal application data to GitHub. The public repository may contain only the application code, schemas, templates, and documentation needed to generate or import the demo locally.

Use clear, focused commits and version tags such as `v0.1.0`. GitHub Releases should be based on tags and include concise release notes. Do not add collaboration or branching workflows beyond what a solo maintainer needs.

Preserve the existing MIT license and do not replace it with another license.