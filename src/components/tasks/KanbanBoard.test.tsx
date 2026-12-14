import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { KanbanBoard } from '@/components/tasks/KanbanBoard'
import { db } from '@/db/db'
import { createTask } from '@/db/tasks'
import { setLanguage } from '@/i18n'
import { makeProject, resetDb } from '@/test/helpers'

beforeEach(async () => {
  await resetDb()
  await setLanguage('en-US')
})

describe('Kanban board', () => {
  it('shows exactly three columns and sorts each by priority', async () => {
    const p = await makeProject()
    const tasks = [
      await createTask(p.id, { title: 'Low one' }),
      await createTask(p.id, { title: 'Critical one', priority: 'critical' }),
      await createTask(p.id, { title: 'High one', priority: 'high' }),
    ]
    render(<KanbanBoard tasks={tasks} onOpen={() => {}} />)
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['To do', 'In progress', 'Completed'])
    const todo = screen.getByRole('region', { name: 'To do' })
    const order = within(todo).getAllByRole('button', { name: /^(Critical|High|Low) one$/ }).map((b) => b.textContent)
    expect(order).toEqual(['Critical one', 'High one', 'Low one'])
    expect(within(todo).getAllByText(/^(Critical|High|Low)$/)).toHaveLength(3) // text priority labels, never color alone
  })

  it('offers keyboard-accessible controls to change status and persists the change', async () => {
    const user = userEvent.setup()
    const p = await makeProject()
    const task = await createTask(p.id, { title: 'Move me' })
    render(<KanbanBoard tasks={[task]} onOpen={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Move to In progress' }))
    await waitFor(async () => expect((await db.tasks.get(task.id))?.status).toBe('in_progress'))
  })

  it('opens the task when its title is activated', async () => {
    const user = userEvent.setup()
    const p = await makeProject()
    const task = await createTask(p.id, { title: 'Open me' })
    let opened = ''
    render(<KanbanBoard tasks={[task]} onOpen={(id) => (opened = id)} />)
    await user.click(screen.getByRole('button', { name: 'Open me' }))
    expect(opened).toBe(task.id)
  })
})
