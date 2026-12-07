# Learning and Notes

## Learning plans

Learning is for tracking study done outside the application. Do not present the application as a course or teaching platform.

A learning plan contains a numbered list of lessons. Each lesson has a title, topics, status, optional resources, exercises, linked tasks, notes, confidence level, and estimated time.

Selecting a lesson shows its topics and details. Provide a `Start learning session` action. Starting a session marks the lesson In Progress, records an ISO UTC start timestamp, and lets the user write a session goal. Finishing a session records its end timestamp and a short summary, updates confidence, and lets the user mark the lesson Complete or needing review.

Lesson completion does not complete linked tasks. A task linked to a lesson remains the same canonical task shown in Tasks, Kanban, Roadmap, and Releases.

Allow users to import, validate, preview, and export learning plans as JSON. Provide a schema, template, format guide, and AI prompt. Invalid imports must not change existing data.

## Notes

Provide a Notes page for each project and quick access to recent notes from Overview. Create notes through a `Create new note` dialog.

Each note has a required title, required body, type, optional tags, external resource links, and optional links to a task, lesson, milestone, or release. Note types include General Note, Technical Decision, Problem and Solution, Research, Idea, and Release Note.

Display notes as cards with type, title, content preview, tags, link count, and last updated date. Support search, filtering by type or tags, and sorting by creation or update date. Selecting a note opens it for reading and editing.

Save note edits locally automatically. Move deleted notes to Trash first; allow restore. Permanent deletion requires confirmation.