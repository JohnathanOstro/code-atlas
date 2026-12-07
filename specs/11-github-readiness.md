# GitHub Repository Readiness

The GitHub repository already exists and uses the MIT license. Do not create or modify the license file.

Prepare the existing repository for public development. Do not publish, push, or create releases unless explicitly asked.

Include or update:

- `README.md` in English with the purpose, features, screenshots, prerequisites, setup, development commands, tests, build instructions, local-only data behavior, backup/import information, and known limitations.
- `.gitignore` for dependencies, build output, local environment files, logs, test coverage, and exported personal data or backups.
- `CHANGELOG.md` for release history.
- `CONTRIBUTING.md` with setup, test, and contribution guidance.
- `SECURITY.md` explaining how to report security issues without exposing sensitive details publicly.
- GitHub Actions CI workflow that runs linting, type checking, tests, and the production build on pushes and pull requests.
- Issue templates for bug reports and feature requests.

Never commit secrets, personal backups, browser data, generated build output, or `.env` files. If environment variables become necessary, provide `.env.example` with placeholder values only.

Use clear, focused commits and version tags such as `v0.1.0`. GitHub Releases should be based on tags and include concise release notes. Do not add collaboration or branching workflows beyond what a solo maintainer needs.

Preserve the existing MIT license and do not replace it with another license.