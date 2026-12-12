import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { createNote } from '@/db/notes'
import { NOTE_TYPES, type Note, type NoteType } from '@/domain/schemas'
import { useLessons, useMilestones, useReleases, useTasks } from '@/lib/hooks'
import { errorMessage, isHttpUrl, splitLines, splitList } from '@/lib/utils'

/** `Create new note` dialog, used from the Notes page and from the Overview quick action. */
export function NoteDialog({ open, projectId, preset, onClose, onCreated }: { open: boolean; projectId: string; preset?: Partial<Note>; onClose: () => void; onCreated?: (n: Note) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const tasks = useTasks(projectId)
  const lessons = useLessons(projectId)
  const milestones = useMilestones(projectId)
  const releases = useReleases(projectId)
  const blank = { title: '', body: '', type: 'general' as NoteType, tags: '', links: '', taskId: '', lessonId: '', milestoneId: '', releaseId: '' }
  const [f, setF] = useState(blank)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => {
    if (open) {
      setF({ ...blank, taskId: preset?.taskId ?? '', lessonId: preset?.lessonId ?? '', milestoneId: preset?.milestoneId ?? '', releaseId: preset?.releaseId ?? '' })
      setErrors({})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const links = splitLines(f.links)
    const next: Record<string, string> = {}
    if (!f.title.trim()) next.title = t('common.required')
    if (!f.body.trim()) next.body = t('common.required')
    const bad = links.find((l) => !isHttpUrl(l))
    if (bad) next.links = t('task.badLink', { url: bad })
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      const n = await createNote(projectId, { title: f.title, body: f.body, type: f.type, tags: splitList(f.tags), links, taskId: f.taskId || null, lessonId: f.lessonId || null, milestoneId: f.milestoneId || null, releaseId: f.releaseId || null })
      toast(t('notes.created'), { kind: 'success' })
      onClose()
      onCreated?.(n)
    } catch (err) {
      toast(errorMessage(err), { kind: 'error' })
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('notes.create')}
      wide
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" type="submit" form="note-form">{t('notes.create')}</Button>
        </>
      }
    >
      <form id="note-form" onSubmit={submit} className="space-y-3 pt-2">
        <div className="grid grid-cols-3 gap-3">
          <Field label={t('common.title')} error={errors.title} className="col-span-2">
            <input className="input" value={f.title} aria-invalid={!!errors.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field label={t('common.type')}>
            <select className="input" value={f.type} onChange={(e) => set('type', e.target.value as NoteType)}>
              {NOTE_TYPES.map((n) => <option key={n} value={n}>{t(`noteType.${n}`)}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t('notes.body')} error={errors.body}>
          <textarea className="input" style={{ minHeight: 140 }} value={f.body} aria-invalid={!!errors.body} onChange={(e) => set('body', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('common.tags')} hint={t('common.commaSeparated')}>
            <input className="input" value={f.tags} onChange={(e) => set('tags', e.target.value)} />
          </Field>
          <Field label={t('notes.links')} hint={t('task.linksHint')} error={errors.links}>
            <textarea className="input code" dir="ltr" style={{ minHeight: 36 }} value={f.links} onChange={(e) => set('links', e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <Field label={t('notes.linkTask')}>
            <select className="input" value={f.taskId} onChange={(e) => set('taskId', e.target.value)}>
              <option value="">{t('common.none')}</option>
              {tasks.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
          </Field>
          <Field label={t('task.lesson')}>
            <select className="input" value={f.lessonId} onChange={(e) => set('lessonId', e.target.value)}>
              <option value="">{t('common.none')}</option>
              {lessons.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
          </Field>
          <Field label={t('task.milestone')}>
            <select className="input" value={f.milestoneId} onChange={(e) => set('milestoneId', e.target.value)}>
              <option value="">{t('common.none')}</option>
              {milestones.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
          </Field>
          <Field label={t('task.release')}>
            <select className="input" value={f.releaseId} onChange={(e) => set('releaseId', e.target.value)}>
              <option value="">{t('common.none')}</option>
              {releases.map((x) => <option key={x.id} value={x.id}>{x.version}</option>)}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  )
}
