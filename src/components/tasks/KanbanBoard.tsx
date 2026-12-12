import { useState } from 'react'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, ArrowRight, GripVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BlockedChip, OverdueChip, PriorityChip, TagChips } from '@/components/ui/Bits'
import { IconButton } from '@/components/ui/Button'
import { placeTask } from '@/db/tasks'
import { isOverdue, sortByPriority } from '@/domain/helpers'
import { TASK_STATUSES, type Task, type TaskStatus } from '@/domain/schemas'
import { formatDateOnly, todayLocal } from '@/lib/dates'
import { cx } from '@/lib/utils'

interface CardProps {
  task: Task
  onOpen: (id: string) => void
  showOverdue: boolean
  overlay?: boolean
}

function CardBody({ task, onOpen, showOverdue, handle }: CardProps & { handle?: React.ReactNode }) {
  const { t } = useTranslation()
  const done = task.status === 'completed'
  const overdue = showOverdue && isOverdue(task, todayLocal())
  const i = TASK_STATUSES.indexOf(task.status)
  const prev = TASK_STATUSES[i - 1]
  const next = TASK_STATUSES[i + 1]
  const move = (s: TaskStatus) => void placeTask(task.id, s)
  return (
    <div className="task-card" data-overdue={overdue || undefined} data-priority={task.priority}>
      <div className="flex items-start gap-1">
        {handle}
        <button type="button" className="min-w-0 flex-1 py-0.5 text-start font-medium" onClick={() => onOpen(task.id)}>
          <span className={cx('block break-words', done && 'muted line-through')}>{task.title}</span>
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <PriorityChip priority={task.priority} />
        {task.blocked && !done && <BlockedChip reason={task.blockedReason} />}
        {overdue && <OverdueChip />}
        {task.dueDate && <span className="small muted tabular-nums" dir="ltr">{formatDateOnly(task.dueDate)}</span>}
        <TagChips tags={task.tags} max={2} />
        <div className="card-actions ms-auto flex gap-1">
          {prev && (
            <IconButton size="sm" label={t('task.moveTo', { status: t(`status.${prev}`) })} onClick={() => move(prev)}>
              <ArrowLeft size={16} className="rtl:-scale-x-100" aria-hidden />
            </IconButton>
          )}
          {next && (
            <IconButton size="sm" label={t('task.moveTo', { status: t(`status.${next}`) })} onClick={() => move(next)}>
              <ArrowRight size={16} className="rtl:-scale-x-100" aria-hidden />
            </IconButton>
          )}
        </div>
      </div>
    </div>
  )
}

function SortableCard(props: CardProps) {
  const { t } = useTranslation()
  const { task } = props
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', status: task.status },
  })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }}>
      <CardBody
        {...props}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            className="mt-0.5 cursor-grab touch-none rounded p-0.5 muted"
            aria-label={t('kanban.drag', { title: task.title })}
            {...attributes}
            {...listeners}
          >
            <GripVertical size={16} aria-hidden />
          </button>
        }
      />
    </div>
  )
}

function Column({ status, tasks, onOpen, showOverdue }: { status: TaskStatus; tasks: Task[]; onOpen: (id: string) => void; showOverdue: boolean }) {
  const { t } = useTranslation()
  const { setNodeRef, isOver } = useDroppable({ id: `col:${status}`, data: { type: 'column', status } })
  return (
    <section ref={setNodeRef} className="column" data-over={isOver || undefined} aria-label={t(`status.${status}`)}>
      <header className="mb-2 flex items-center justify-between px-1">
        <h3>{t(`status.${status}`)}</h3>
        <span className="chip">{tasks.length}</span>
      </header>
      <SortableContext items={tasks.map((x) => x.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-10 flex-col gap-2">
          {tasks.map((task) => (
            <SortableCard key={task.id} task={task} onOpen={onOpen} showOverdue={showOverdue} />
          ))}
          {!tasks.length && <p className="small muted px-1 py-2">{t('kanban.empty')}</p>}
        </div>
      </SortableContext>
    </section>
  )
}

/** Exactly three columns. Each column is sorted by priority, with manual ordering inside a priority. */
export function KanbanBoard({ tasks, onOpen, showOverdue = true }: { tasks: Task[]; onOpen: (id: string) => void; showOverdue?: boolean }) {
  const { t } = useTranslation()
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const titleOf = (id: unknown) => tasks.find((x) => x.id === id)?.title ?? ''
  const active = tasks.find((x) => x.id === activeId)

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null)
    const data = e.over?.data.current as { type: 'task' | 'column'; status: TaskStatus } | undefined
    if (!e.over || !data) return
    void placeTask(String(e.active.id), data.status, data.type === 'task' ? String(e.over.id) : null)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        screenReaderInstructions: { draggable: t('kanban.help') },
        announcements: {
          onDragStart: ({ active }) => t('kanban.pickedUp', { title: titleOf(active.id) }),
          onDragOver: () => undefined,
          onDragEnd: ({ active, over }) => (over ? t('kanban.dropped', { title: titleOf(active.id) }) : t('kanban.cancelled', { title: titleOf(active.id) })),
          onDragCancel: ({ active }) => t('kanban.cancelled', { title: titleOf(active.id) }),
        },
      }}
    >
      <div className="kanban">
        {TASK_STATUSES.map((s) => (
          <Column key={s} status={s} tasks={sortByPriority(tasks.filter((x) => x.status === s))} onOpen={onOpen} showOverdue={showOverdue} />
        ))}
      </div>
      <DragOverlay>{active ? <CardBody task={active} onOpen={onOpen} showOverdue={showOverdue} overlay /> : null}</DragOverlay>
    </DndContext>
  )
}
