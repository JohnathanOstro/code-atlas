import {
  Binary, BookOpen, Box, Braces, Bug, Cloud, Cpu, Database, GitBranch, Globe, Image as ImageIcon, Layers, Lock, Monitor, Package,
  Rocket, Server, Shield, Terminal, Wrench, Zap, Gamepad2, type LucideIcon,
} from 'lucide-react'
import { hashHue } from '@/lib/utils'
import type { Project } from '@/domain/schemas'

/** Built-in icons ship inside the app bundle; nothing is fetched at runtime. */
export const BUILTIN_ICONS: Record<string, LucideIcon> = {
  terminal: Terminal, braces: Braces, globe: Globe, monitor: Monitor, cpu: Cpu, gamepad: Gamepad2, package: Package, database: Database,
  server: Server, cloud: Cloud, bug: Bug, rocket: Rocket, book: BookOpen, wrench: Wrench, shield: Shield, lock: Lock, layers: Layers,
  box: Box, branch: GitBranch, zap: Zap, image: ImageIcon, binary: Binary,
}

export const ICON_COLORS = ['#5EA8FF', '#22C55E', '#FACC15', '#F97316', '#EF4444', '#A78BFA', '#EC4899', '#14B8A6']

const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts[1][0] ?? '') : '')).toUpperCase()
}

export function ProjectIcon({ project, size = 28 }: { project: Pick<Project, 'icon' | 'name'>; size?: number }) {
  const icon = project.icon
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.29), flex: 'none' as const }
  if (icon.kind === 'image') return <img src={icon.dataUrl} alt="" style={{ ...box, objectFit: 'cover' }} />
  if (icon.kind === 'builtin') {
    const I = BUILTIN_ICONS[icon.name] ?? Box
    return (
      <span aria-hidden className="inline-flex items-center justify-center" style={{ ...box, background: icon.color, color: '#0b1220' }}>
        <I size={Math.round(size * 0.64)} />
      </span>
    )
  }
  const bg = icon.kind === 'initials' ? icon.bg : `hsl(${hashHue(project.name)} 55% 40%)`
  const text = icon.kind === 'initials' ? icon.text : initialsOf(project.name)
  return (
    <span aria-hidden className="inline-flex items-center justify-center font-semibold" style={{ ...box, background: bg, color: '#fff', fontSize: Math.round(size * 0.42) }}>
      {text.slice(0, 2)}
    </span>
  )
}
