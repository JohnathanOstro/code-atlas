# Project Setup and Settings

## New project wizard

Create projects through a multi-step wizard with progress, Back and Next controls, and draft preservation.

### 1. Project identity

Collect the required project name and optional description, goal, project type, icon, and accent color. The icon editor offers:

- Upload an image from the computer.
- Use initials with a chosen background color.
- Choose a built-in icon and color.
- Use the automatically generated default icon.

Show a camera or pencil affordance on the icon preview. Built-in icons must be bundled with the application.

### 2. Project type and template

Offer suitable project types, including CLI tool, web app, desktop app, programming language, operating system, library/package, game engine, and custom project. Allow starting blank, using a project template, importing a plan, or duplicating an existing project.

### 3. Languages and technologies

Allow multiple programming languages. For each selected language, show searchable suggestions for relevant libraries and frameworks, plus a way to add custom technologies. Suggest relevant cheat sheet packs for the selected stack.

### 4. Tools and repository

Allow optional development tools, local project path, useful commands, and GitHub repository URL. The GitHub URL is a link only; do not connect to the GitHub API. Let the user select which suggested cheat sheet packs to include.

### 5. Initial plan

Allow setting initial milestones, learning topics, and a first task, or leaving these empty for later.

### 6. Review and create

Show a complete summary before creating the project. Provide a final `Create project` action.

## Settings

Keep global settings separate from project settings. Global defaults must not silently change existing project-specific values.

Global settings include language, theme, accessibility, data export/import, storage usage, roadmap and learning formats, and global cheat sheet management.

Project settings include project details, roadmap and learning plans, task behavior, releases, selected cheat sheet packs, project export/import, storage usage, snapshots, archive, and deletion. Project settings affect only that project.

## Import safety

Validate imported JSON and show a preview before applying changes. Support `Create copy`, `Merge`, and `Replace` where relevant. Create a local snapshot before replacing data or a roadmap. Preserve existing progress and relationships during Merge. Failed validation or failed writes must leave existing data unchanged.