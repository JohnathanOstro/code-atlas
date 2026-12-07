# Cheat Sheet

Provide two top-level tabs: `PL` (Programming Languages) and `CLI Tools`.

Each tab has a searchable sidebar and a main content area with a separate search for entries. In RTL, place the sidebar on the right; in LTR, place it on the left.

Show entries relevant to the current project’s selected languages, libraries, frameworks, and tools. The global Cheat Sheet shows all available packs.

Organize PL packs by language, then by core language features, standard library, libraries, and frameworks. Organize CLI Tools by tool and category.

Display entries as a scannable list with a name, short syntax, one-line description, tags, and a favorite control. Selecting an entry opens a dialog with its name, full syntax or function signature, description, copy action, tags, and an official documentation link when available.

Provide a `See more` control for usage examples and common mistakes when available. Mark dangerous commands clearly and explain their effect. Never execute commands.

Provide premade packs, including Python, Pillow, pytest, and Git. During project creation, suggest packs based on selected technologies and let users choose which to include. Project settings allow adding or removing packs, hiding entries, favoriting project-specific entries, and adding custom entries or categories.

Keep premade pack data separate from UI code and validate imported packs using `cheatsheet-pack.schema.json`. Do not edit shared premade entries directly; allow users to create a project-specific copy.