/** Suggestions for the new-project wizard. Users can always add their own. */
export const LANGUAGES = ['Python', 'JavaScript', 'TypeScript', 'C', 'C++', 'C#', 'Java', 'Go', 'Rust', 'Kotlin', 'Swift', 'PHP', 'Ruby', 'Lua', 'Dart', 'Zig', 'Assembly', 'Bash', 'SQL']

export const TECH_BY_LANGUAGE: Record<string, string[]> = {
  Python: ['Pillow', 'pytest', 'NumPy', 'pandas', 'Click', 'Typer', 'argparse', 'Requests', 'Flask', 'FastAPI', 'Django', 'SQLAlchemy', 'Pygame', 'Tkinter', 'PyQt'],
  JavaScript: ['Node.js', 'React', 'Vue', 'Svelte', 'Express', 'Vite', 'Jest', 'Vitest', 'Electron'],
  TypeScript: ['React', 'Vite', 'Node.js', 'Vitest', 'Zod', 'Tailwind CSS', 'Next.js', 'Electron'],
  C: ['libc', 'POSIX', 'CMake', 'Make', 'SDL2', 'GTK'],
  'C++': ['STL', 'Boost', 'Qt', 'CMake', 'SFML', 'Catch2', 'GoogleTest'],
  'C#': ['.NET',  'ASP.NET Core', 'WPF', 'Unity', 'xUnit', 'Entity Framework'],
  Java: ['Spring Boot', 'JavaFX', 'JUnit', 'Maven', 'Gradle'],
  Go: ['net/http', 'Cobra', 'Gin', 'testing'],
  Rust: ['Cargo', 'clap', 'Tokio', 'serde', 'Bevy'],
  Kotlin: ['Ktor', 'Jetpack Compose', 'Coroutines'],
  Swift: ['SwiftUI', 'UIKit', 'Combine'],
  PHP: ['Laravel', 'Symfony', 'Composer'],
  Ruby: ['Rails', 'RSpec', 'Sinatra'],
  Lua: ['LÖVE', 'Neovim API'],
  Dart: ['Flutter'],
  Zig: ['std'],
  Assembly: ['NASM', 'GAS', 'QEMU'],
  Bash: ['coreutils', 'ShellCheck'],
  SQL: ['SQLite', 'PostgreSQL', 'MySQL'],
}

export const TOOLS = ['Git', 'GitHub', 'Docker', 'VS Code', 'npm', 'pip', 'uv', 'Make', 'CMake', 'Cargo', 'GitHub Actions', 'QEMU', 'GDB', 'Valgrind']
