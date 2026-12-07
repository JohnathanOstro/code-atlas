# Dashboard and Projects

## Main dashboard

Use a vertical project sidebar. Place it on the right in RTL and on the left in LTR. Each project row shows its icon and name. Highlight the active project. Include project search, an Archive view, and a `New project` action.

Show Archive and Delete controls on a project row only on hover, keyboard focus, or when the row is active. Archive hides the project from the main list and preserves its data. Restore returns it to the main list. Delete moves it to Trash; permanent deletion requires a clear confirmation.

The main dashboard shows recently opened projects as cards. Each card includes the project icon, name, short description, main technologies, progress, open or blocked task counts, and last-opened time. Make the full card open the project.

## Project pages

Every non-dashboard page has a top-level `Dashboard` button that always navigates to the main dashboard. On project pages, show the project icon and name and the current section in the header.

Provide project navigation for:

- Overview
- Roadmap
- Tasks
- Learning
- Cheat Sheet
- Notes
- Releases
- Project Settings

Each project is independent. Its tasks, roadmap, learning plan, notes, releases, and progress belong only to that project. The global dashboard may summarize information across projects without sharing or duplicating project data.

## Overview

Divide the project Overview into four areas:

1. Project details, editable except for the project name in this view.
2. Project status and progress, including the active milestone, next action, and open or blocked task counts.
3. A Kanban board with exactly three columns: `To do`, `In progress`, and `Completed`.
4. Tasks due today above recent project notes.

Show recent activity when space allows. Include a quick action for creating a task or note.

## Global search

Provide global search for projects, tasks, roadmaps, lessons, notes, releases, and cheat sheet entries. Open it with `Ctrl+K` on Windows/Linux and `Cmd+K` on macOS. Search results navigate to the relevant item.