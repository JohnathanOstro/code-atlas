import i18n from '@/i18n'
import { uid } from '@/lib/utils'
import type { ChecklistItem } from '@/domain/schemas'

const KEYS = ['tests', 'version', 'docs', 'issues', 'tag', 'notes'] as const

/** Default release checklist items, in the active UI language. Users can freely edit them afterwards. */
export const defaultChecklist = (): string[] => KEYS.map((k) => i18n.t(`release.default.${k}`))

export const checklistFrom = (texts: string[]): ChecklistItem[] => texts.map((text) => ({ id: uid(), text, done: false }))
