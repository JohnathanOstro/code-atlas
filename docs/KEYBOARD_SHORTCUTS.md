# Keyboard Shortcuts

This document describes the keyboard shortcuts and keyboard interactions available in Code Atlas.

Unless otherwise specified, standard keyboard navigation is supported throughout the application.

## Global Shortcuts

| Shortcut           | Windows / Linux | macOS     | Action                          |
| ------------------ | --------------- | --------- | ------------------------------- |
| Open Global Search | `Ctrl + K`      | `Cmd + K` | Opens the global search dialog. |

## Global Search

Global Search allows you to navigate directly to projects, tasks, roadmaps, lessons, notes, releases, and cheat sheet entries.

| Key          | Action                                             |
| ------------ | -------------------------------------------------- |
| `Arrow Down` | Moves the selection to the next search result.     |
| `Arrow Up`   | Moves the selection to the previous search result. |
| `Enter`      | Opens the currently selected result.               |
| `Escape`     | Closes the search dialog.                          |

The selection does not wrap around: pressing `Arrow Down` on the last result or `Arrow Up` on the first result keeps the current selection.

## Navigation

Code Atlas supports standard keyboard navigation across its interface.

| Key           | Action                                                      |
| ------------- | ----------------------------------------------------------- |
| `Tab`         | Moves focus to the next interactive element.                |
| `Shift + Tab` | Moves focus to the previous interactive element.            |
| `Enter`       | Activates the focused button or interactive element.        |
| `Space`       | Activates the focused button or toggles supported controls. |

Interactive elements display a visible focus indicator.

## Kanban Board

The Kanban board supports both keyboard-based drag-and-drop and dedicated controls for moving tasks between columns.

### Drag and Drop

| Key          | Action                                      |
| ------------ | ------------------------------------------- |
| `Space`      | Picks up the focused task.                  |
| `Arrow Keys` | Moves the task between available positions. |
| `Space`      | Drops the task at the selected position.    |
| `Escape`     | Cancels the drag operation.                 |

### Move Between Columns

Each task also provides dedicated buttons for changing its status without using drag-and-drop.

| Control                 | Action                                        |
| ----------------------- | --------------------------------------------- |
| Move to previous status | Moves the task to the previous Kanban column. |
| Move to next status     | Moves the task to the next Kanban column.     |

These controls are available through standard keyboard navigation.

## Date Picker

The Date Picker supports full keyboard navigation, including locale-aware behavior.

### Date Navigation

| Key           | Action                                                                          |
| ------------- | ------------------------------------------------------------------------------- |
| `Arrow Left`  | Moves to the previous day in LTR layouts; moves to the next day in RTL layouts. |
| `Arrow Right` | Moves to the next day in LTR layouts; moves to the previous day in RTL layouts. |
| `Arrow Up`    | Moves one week backward.                                                        |
| `Arrow Down`  | Moves one week forward.                                                         |
| `Page Up`     | Moves one month backward.                                                       |
| `Page Down`   | Moves one month forward.                                                        |
| `Home`        | Moves to the first day of the current week.                                     |
| `End`         | Moves to the last day of the current week.                                      |

The first and last days of the week follow the active locale.

### Selection and Closing

| Key      | Action                                                      |
| -------- | ----------------------------------------------------------- |
| `Enter`  | Selects the currently focused date.                         |
| `Escape` | Closes the Date Picker without changing the selected date.  |
| `Tab`    | Closes the Date Picker and returns focus to the date field. |

The Date Picker returns focus to its trigger after a date is selected or the calendar is closed.

## Language Menu

The Language Menu supports keyboard navigation and selection.

### Opening the Menu

| Key          | Action                   |
| ------------ | ------------------------ |
| `Enter`      | Opens the language menu. |
| `Space`      | Opens the language menu. |
| `Arrow Down` | Opens the language menu. |
| `Arrow Up`   | Opens the language menu. |

### Navigating and Selecting Languages

| Key          | Action                                                       |
| ------------ | ------------------------------------------------------------ |
| `Arrow Down` | Moves to the next language.                                  |
| `Arrow Up`   | Moves to the previous language.                              |
| `Home`       | Moves to the first language.                                 |
| `End`        | Moves to the last language.                                  |
| `A–Z`        | Jumps to a language whose name begins with the typed letter. |
| `Enter`      | Selects the focused language.                                |
| `Space`      | Selects the focused language.                                |
| `Escape`     | Closes the menu and returns focus to the language button.    |
| `Tab`        | Closes the menu.                                             |

Language navigation wraps around: moving past the last language returns to the first, and vice versa.

## Dialogs and Modals

Dialogs and modals support keyboard focus management.

| Key           | Action                                                             |
| ------------- | ------------------------------------------------------------------ |
| `Escape`      | Closes the active dialog or modal.                                 |
| `Tab`         | Moves focus to the next interactive element inside the dialog.     |
| `Shift + Tab` | Moves focus to the previous interactive element inside the dialog. |

Additional behavior:

- Focus is moved into the dialog when it opens.
- Focus is trapped inside the active dialog.
- The rest of the application is made unavailable for keyboard interaction while a modal is open.
- When a dialog closes, focus returns to the element that opened it.
- When dialogs are nested, `Escape` closes the topmost dialog first.

## Forms and Checklists

| Key           | Action                                                        |
| ------------- | ------------------------------------------------------------- |
| `Enter`       | Adds a new item when focused on the new checklist item input. |
| `Tab`         | Moves between form controls and buttons.                      |
| `Shift + Tab` | Moves backward between form controls and buttons.             |
| `Space`       | Toggles a focused checkbox.                                   |

Checklist actions such as reordering and removing items are also available through dedicated buttons.

## Accessibility

Code Atlas aims to provide a keyboard-accessible interface.

- Interactive elements can be reached using standard keyboard navigation.
- Visible focus indicators help identify the currently focused element.
- Dialogs manage focus and prevent navigation outside the active modal.
- Menus and interactive components provide keyboard navigation.
- The Kanban board supports keyboard-based drag-and-drop as well as dedicated movement controls.
- Date Picker navigation adapts to the active locale, including RTL layouts.

## Experimental / In Testing

There are currently no documented experimental keyboard shortcuts or interactions.