import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { createTask, type NewTaskInput } from '@/db/tasks'
import type { Task } from '@/domain/schemas'
import { errorMessage } from '@/lib/utils'

/** `Add task` creates a To do task with Low priority, no due date and no tags. */
export function NewTaskDialog({ projectId, preset, onClose, onCreated }: { projectId: string; preset: Partial<NewTaskInput> | null; onClose: () => void; onCreated: (t: Task) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (preset) {
      setTitle('')
      setError('')
    }
  }, [preset])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError(t('common.required'))
    try {
      const task = await createTask(projectId, { ...preset, title })
      toast(t('task.created'))
      onClose()
      onCreated(task)
    } catch (err) {
      toast(errorMessage(err), { kind: 'error' })
    }
  }

  return (
    <Modal
      open={!!preset}
      onClose={onClose}
      title={t('task.add')}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" type="submit" form="new-task-form">
            {t('task.add')}
          </Button>
        </>
      }
    >
      <form id="new-task-form" onSubmit={submit} className="space-y-3 pt-2">
        <Field label={t('common.title')} error={error}>
          <input className="input" value={title} aria-invalid={!!error} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <p className="small muted">{t('task.addHint')}</p>
      </form>
    </Modal>
  )
}
