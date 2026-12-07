# Demo Project and Tests

Include `steg` as a complete but lightweight demo project. It must be editable like any other project.

Seed it with:

- Project details for a Python CLI tool that hides and extracts files in PNG images using LSB steganography.
- 12 lessons covering binary data, bitwise operations, binary file I/O, headers and endianness, Pillow, LSB, Python packages, CLI design, pytest, packaging, Git, and the v0.1.0 release.
- 5–6 milestones.
- 20–30 practical development tasks.
- 4–6 example notes, including key technical decisions and project limitations.
- A planned `0.1.0` release with its own checklist.
- Alpha, Beta, and Release Candidate prereleases.
- Cheat sheet packs for Python, Pillow, pytest, and Git.

Use stable IDs and valid links between seeded entities. Tasks must remain single canonical records shared across Kanban, Roadmap, Learning, and Releases. Keep the seeded project useful without filling every view with sample content.

Add focused automated tests for failure-prone behavior:

- Project creation and persistence after refresh.
- Task creation, Kanban movement, completion, and reopening.
- Task consistency between Kanban and Roadmap.
- Trash and restore.
- JSON import in Merge, Replace, and Create copy modes.
- Project export and reimport without broken relationships.
- Hebrew/English switching and RTL/LTR direction.
- Invalid Roadmap and Learning JSON leaving existing data unchanged.