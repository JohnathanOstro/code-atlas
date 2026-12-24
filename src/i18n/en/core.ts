export default {
  'app.name': 'Code Atlas',
  'startup.failedTitle': 'Code Atlas could not open its local storage',
  'startup.failedBody': 'Your browser blocked or could not open IndexedDB. Private browsing modes and some privacy settings disable it. Nothing was sent anywhere.',

  'common.add': 'Add', 'common.any': 'Any', 'common.apply': 'Apply', 'common.back': 'Back', 'common.cancel': 'Cancel', 'common.close': 'Close',
  'common.commaSeparated': 'Separate with commas', 'common.confirm': 'Confirm', 'common.copied': 'Copied', 'common.copy': 'Copy',
  'common.copyFailed': 'Could not copy. Select the text and copy it manually.', 'common.delete': 'Delete', 'common.description': 'Description',
  'common.dueDate': 'Due date', 'common.edit': 'Edit', 'common.less': 'See less', 'common.more': 'See more', 'common.name': 'Name', 'common.next': 'Next',
  'common.none': 'None', 'common.notes': 'Notes', 'common.priority': 'Priority', 'common.progress': 'Progress', 'common.remove': 'Remove',
  'common.required': 'This field is required.', 'common.restore': 'Restore', 'common.save': 'Save changes', 'common.saved': 'Changes saved.',
  'common.status': 'Status', 'common.tags': 'Tags', 'common.title': 'Title', 'common.type': 'Type', 'common.undo': 'Undo',

  'nav.dashboard': 'Dashboard', 'nav.archive': 'Archive', 'nav.newProject': 'New project', 'nav.settings': 'Settings', 'nav.trash': 'Trash',
  'nav.globalCheatSheet': 'Cheat Sheet', 'nav.overview': 'Overview', 'nav.roadmap': 'Roadmap', 'nav.tasks': 'Tasks', 'nav.learning': 'Learning',
  'nav.cheatSheet': 'Cheat Sheet', 'nav.notes': 'Notes', 'nav.releases': 'Releases', 'nav.projectSettings': 'Project Settings',

  'sidebar.label': 'Projects sidebar', 'sidebar.projects': 'Projects', 'sidebar.search': 'Search projects', 'sidebar.collapse': 'Collapse sidebar',
  'sidebar.expand': 'Expand sidebar', 'sidebar.empty': 'No projects yet.', 'sidebar.noMatch': 'No projects match your search.',

  'search.open': 'Open global search', 'search.placeholder': 'Search everything…', 'search.title': 'Global search', 'search.none': 'Nothing found.',
  'search.kind.project': 'Project', 'search.kind.task': 'Task', 'search.kind.roadmap': 'Roadmap', 'search.kind.lesson': 'Lesson',
  'search.kind.note': 'Note', 'search.kind.release': 'Release', 'search.kind.cheat': 'Cheat sheet',

  'dashboard.recent': 'Recently opened', 'dashboard.summary': 'Summary across projects', 'dashboard.empty': 'No projects yet',
  'dashboard.emptyHint': 'Create your first project to start planning, learning and tracking.', 'dashboard.noDescription': 'No description yet.',
  'dashboard.neverOpened': 'Never opened', 'dashboard.openBlocked': '{{open}} open · {{blocked}} frozen',
  'dashboard.stat.projects': 'Projects', 'dashboard.stat.open': 'Open tasks', 'dashboard.stat.blocked': 'Frozen tasks', 'dashboard.stat.today': 'Due today',
  'archive.empty': 'The archive is empty', 'archive.hint': 'Archived projects keep all their data and can be restored at any time.',

  'project.new': 'New project', 'project.name': 'Project name', 'project.type': 'Project type', 'project.goal': 'Goal', 'project.icon': 'Icon',
  'project.accent': 'Accent color', 'project.languages': 'Languages', 'project.technologies': 'Libraries and frameworks', 'project.tools': 'Development tools',
  'project.localPath': 'Local project path', 'project.commands': 'Useful commands', 'project.commandsHint': 'One per line. They are only stored and shown, never run.',
  'project.repoUrl': 'GitHub repository URL', 'project.badUrl': 'Enter a full web address that starts with https://',
  'project.archive': 'Archive', 'project.archived': 'Project archived.', 'project.restored': 'Project restored.', 'project.delete': 'Delete',
  'project.movedToTrash': 'Project moved to Trash.', 'project.deleteTitle': 'Delete “{{name}}”?',
  'project.deleteHint': 'The project moves to Trash. You can restore it later; permanent deletion happens only from Trash.',
  'project.notFound': 'This project was not found', 'project.sections': 'Project sections',

  'projectType.cli_tool': 'CLI tool', 'projectType.web_app': 'Web app', 'projectType.desktop_app': 'Desktop app', 'projectType.programming_language': 'Programming language',
  'projectType.operating_system': 'Operating system', 'projectType.library': 'Library / package', 'projectType.game_engine': 'Game / Game engine', 'projectType.custom': 'Custom project',

  'status.todo': 'To do', 'status.in_progress': 'In progress', 'status.completed': 'Completed',
  'priority.low': 'Low', 'priority.normal': 'Normal', 'priority.high': 'High', 'priority.critical': 'Critical',

  'kanban.empty': 'No tasks here.', 'kanban.drag': 'Drag task: {{title}}',
  'kanban.help': 'Press Space or Enter to pick up a task, use the arrow keys to move it, and Space or Enter to drop it. Escape cancels.',
  'kanban.pickedUp': 'Picked up task {{title}}.', 'kanban.dropped': 'Dropped task {{title}}.', 'kanban.cancelled': 'Moving {{title}} was cancelled.',

  'settings.switchLanguage': 'Switch language', 'settings.themeLight': 'Switch to light theme', 'settings.themeDark': 'Switch to dark theme',
} as Record<string, string>
