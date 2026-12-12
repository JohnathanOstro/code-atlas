import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, Camera, Download, EyeOff, FileUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { backupStrategy } from '@/components/projects/backupImport'
import { CustomEntryDialog } from '@/components/projects/CustomEntryDialog'
import { FormatTools } from '@/components/projects/FormatTools'
import { IconEditor } from '@/components/projects/IconEditor'
import { ImportDialog } from '@/components/projects/ImportDialog'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { StorageInfo } from '@/components/projects/StorageInfo'
import { Button } from '@/components/ui/Button'
import { Field, Section } from '@/components/ui/Bits'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { buildBackupFile } from '@/db/bundle'
import { db } from '@/db/db'
import { deleteCustomEntry, setEntryHidden, setProjectPacks } from '@/db/cheatsheet'
import { exportLearningFile } from '@/db/learning'
import { archiveProject, updateProject } from '@/db/projects'
import { exportRoadmapFile } from '@/db/roadmap'
import { createSnapshot } from '@/db/snapshots'
import { restoreFromTrash, trashProject } from '@/db/trash'
import { PROJECT_TYPES, type CheatEntry, type ProjectIcon, type ProjectType } from '@/domain/schemas'
import { todayLocal } from '@/lib/dates'
import { errorMessage, isHttpUrl, slugify, splitLines, splitList, downloadText } from '@/lib/utils'
import { SnapshotList } from './SettingsPage'

export default function ProjectSettingsPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const { project } = useProjectCtx()
  const [importing, setImporting] = useState(false)
  const [editing, setEditing] = useState<CheatEntry | 'new' | null>(null)
  const packs = useLiveQuery(() => db.cheatsheetPacks.toArray(), [], [])
  const entries = useLiveQuery(() => db.cheatsheetEntries.toArray(), [], [] as CheatEntry[])
  const [f, setF] = useState({ name: project.name, description: project.description ?? '', goal: project.goal ?? '', type: project.type as ProjectType, accent: project.accent, languages: project.languages.join(', '), technologies: project.technologies.join(', '), tools: project.tools.join(', '), localPath: project.localPath ?? '', commands: project.commands.join('\n'), repoUrl: project.repoUrl ?? '' })
  const [icon, setIcon] = useState<ProjectIcon>(project.icon)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [checklist, setChecklist] = useState(project.settings.releaseChecklist.join('\n'))
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))

  const hidden = useMemo(() => entries.filter((e) => project.hiddenEntryIds.includes(e.id)), [entries, project.hiddenEntryIds])
  const custom = entries.filter((e) => e.projectId === project.id)
  const selectable = packs.filter((p) => !p.id.startsWith('custom-'))

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!f.name.trim()) next.name = t('common.required')
    if (f.repoUrl.trim() && !isHttpUrl(f.repoUrl.trim())) next.repoUrl = t('project.badUrl')
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      await updateProject(project.id, { name: f.name.trim(), description: f.description || undefined, goal: f.goal || undefined, type: f.type, accent: f.accent, icon, languages: splitList(f.languages), technologies: splitList(f.technologies), tools: splitList(f.tools), localPath: f.localPath || undefined, commands: splitLines(f.commands), repoUrl: f.repoUrl.trim() || undefined })
      toast(t('common.saved'), { kind: 'success' })
    } catch (er) { toast(errorMessage(er), { kind: 'error' }) }
  }
  const setting = (patch: Partial<typeof project.settings>) => updateProject(project.id, { settings: { ...project.settings, ...patch } })

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Section title={t('projectSettings.details')}>
        <form onSubmit={saveDetails} className="space-y-3">
          <div className="flex items-start gap-6"><IconEditor name={f.name} value={icon} onChange={setIcon} /><p className="small muted max-w-xs pt-2">{t('icon.saveHint')}</p></div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('project.name')} error={errors.name}><input className="input" value={f.name} aria-invalid={!!errors.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label={t('project.type')}><select className="input" value={f.type} onChange={(e) => set('type', e.target.value as ProjectType)}>{PROJECT_TYPES.map((x) => <option key={x} value={x}>{t(`projectType.${x}`)}</option>)}</select></Field>
            <Field label={t('common.description')} className="col-span-2"><textarea className="input" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
            <Field label={t('project.goal')} className="col-span-2"><input className="input" value={f.goal} onChange={(e) => set('goal', e.target.value)} /></Field>
            <Field label={t('project.languages')} hint={t('common.commaSeparated')}><input className="input" value={f.languages} onChange={(e) => set('languages', e.target.value)} /></Field>
            <Field label={t('project.technologies')} hint={t('common.commaSeparated')}><input className="input" value={f.technologies} onChange={(e) => set('technologies', e.target.value)} /></Field>
            <Field label={t('project.tools')} hint={t('common.commaSeparated')}><input className="input" value={f.tools} onChange={(e) => set('tools', e.target.value)} /></Field>
            <Field label={t('project.accent')}><input type="color" className="input p-1" value={f.accent} onChange={(e) => set('accent', e.target.value)} /></Field>
            <Field label={t('project.repoUrl')} error={errors.repoUrl}><input className="input code" dir="ltr" value={f.repoUrl} aria-invalid={!!errors.repoUrl} onChange={(e) => set('repoUrl', e.target.value)} /></Field>
            <Field label={t('project.localPath')}><input className="input code" dir="ltr" value={f.localPath} onChange={(e) => set('localPath', e.target.value)} /></Field>
            <Field label={t('project.commands')} hint={t('project.commandsHint')} className="col-span-2"><textarea className="input code" dir="ltr" value={f.commands} onChange={(e) => set('commands', e.target.value)} /></Field>
          </div>
          <div className="flex justify-end"><Button variant="primary" type="submit">{t('common.save')}</Button></div>
        </form>
      </Section>

      <Section title={t('projectSettings.plans')}>
        <p className="muted mb-3">{t('projectSettings.plansHint')}</p>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button onClick={async () => downloadText(`${slugify(project.name)}-roadmap.json`, JSON.stringify(await exportRoadmapFile(project.id), null, 2))}><Download size={16} aria-hidden />{t('roadmap.export')}</Button>
          <Button onClick={async () => downloadText(`${slugify(project.name)}-learning-plan.json`, JSON.stringify(await exportLearningFile(project.id), null, 2))}><Download size={16} aria-hidden />{t('learning.export')}</Button>
        </div>
        <FormatTools kind="roadmap" /><div className="mt-2"><FormatTools kind="learning" /></div>
      </Section>

      <Section title={t('projectSettings.tasks')}>
        <div className="space-y-2">
          <label className="check"><input type="checkbox" checked={project.settings.openPanelOnCreate} onChange={(e) => setting({ openPanelOnCreate: e.target.checked })} />{t('projectSettings.openPanel')}</label><br />
          <label className="check"><input type="checkbox" checked={project.settings.showOverdue} onChange={(e) => setting({ showOverdue: e.target.checked })} />{t('projectSettings.showOverdue')}</label>
        </div>
      </Section>

      <Section title={t('projectSettings.releases')}>
        <div className="space-y-3">
          <Field label={t('projectSettings.defaultChecklist')} hint={t('learning.onePerLine')}><textarea className="input" style={{ minHeight: 120 }} value={checklist} onChange={(e) => setChecklist(e.target.value)} /></Field>
          <Button onClick={async () => { await setting({ releaseChecklist: splitLines(checklist) }); toast(t('common.saved'), { kind: 'success' }) }}>{t('common.save')}</Button>
          <label className="check block"><input type="checkbox" checked={project.settings.prereleaseCopiesChecklist} onChange={(e) => setting({ prereleaseCopiesChecklist: e.target.checked })} />{t('projectSettings.prereleaseCopy')}</label>
        </div>
      </Section>

      <Section title={t('projectSettings.cheatSheets')}>
        <h3 className="mb-1">{t('projectSettings.packs')}</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {selectable.map((p) => (
            <label key={p.id} className="check rounded-xl bg-elevated px-3 py-2">
              <input type="checkbox" checked={project.packIds.includes(p.id)} onChange={(e) => setProjectPacks(project.id, e.target.checked ? [...project.packIds, p.id] : project.packIds.filter((i) => i !== p.id))} />
              {p.name}<span className="small muted">{p.tab === 'pl' ? t('cheat.tab.pl') : t('cheat.tab.cli')}</span>
            </label>
          ))}
        </div>
        <div className="mb-1 mt-4 flex items-center justify-between"><h3>{t('projectSettings.customEntries')}</h3><Button size="sm" onClick={() => setEditing('new')}><Plus size={14} aria-hidden />{t('cheat.addEntry')}</Button></div>
        <ul className="space-y-1.5">
          {custom.map((e) => (
            <li key={e.id} className="flex items-center gap-2 rounded-xl bg-elevated px-3 py-2"><span className="font-medium">{e.name}</span><span className="chip">{e.category}</span>
              <span className="ms-auto flex gap-1"><Button size="sm" variant="ghost" onClick={() => setEditing(e)}><Pencil size={14} aria-hidden />{t('common.edit')}</Button>
                <Button size="sm" variant="ghost" onClick={async () => { if (await confirm({ title: t('cheat.deleteEntry'), danger: true, confirmLabel: t('common.delete') })) await deleteCustomEntry(e.id) }}><Trash2 size={14} aria-hidden />{t('common.delete')}</Button></span></li>
          ))}
          {!custom.length && <li className="small muted">{t('projectSettings.noCustom')}</li>}
        </ul>
        <h3 className="mb-1 mt-4">{t('projectSettings.hiddenEntries')}</h3>
        <ul className="space-y-1.5">
          {hidden.map((e) => <li key={e.id} className="flex items-center gap-2 rounded-xl bg-elevated px-3 py-2"><EyeOff size={14} aria-hidden className="muted" />{e.name}<Button size="sm" className="ms-auto" onClick={() => setEntryHidden(project.id, e.id, false)}>{t('cheat.unhide')}</Button></li>)}
          {!hidden.length && <li className="small muted">{t('projectSettings.noHidden')}</li>}
        </ul>
      </Section>

      <Section title={t('projectSettings.exportImport')}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => downloadText(`${slugify(project.name)}-project-${todayLocal()}.json`, JSON.stringify(await buildBackupFile('project', [project.id]), null, 2))}><Download size={16} aria-hidden />{t('projectSettings.exportProject')}</Button>
          <Button onClick={() => setImporting(true)}><FileUp size={16} aria-hidden />{t('projectSettings.importProject')}</Button>
        </div>
        <h3 className="mb-1 mt-4">{t('settings.storage')}</h3>
        <StorageInfo projectId={project.id} />
      </Section>

      <Section title={t('projectSettings.snapshots')} action={<Button size="sm" onClick={async () => { await createSnapshot(project.id, 'manual'); toast(t('snapshots.created'), { kind: 'success' }) }}><Camera size={14} aria-hidden />{t('snapshots.create')}</Button>}>
        <SnapshotList projectId={project.id} />
      </Section>

      <Section title={t('projectSettings.danger')}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => { await archiveProject(project.id); nav('/'); toast(t('project.archived')) }}><Archive size={16} aria-hidden />{t('project.archive')}</Button>
          <Button variant="danger" onClick={async () => {
            if (!(await confirm({ title: t('project.deleteTitle', { name: project.name }), message: t('project.deleteHint'), danger: true, confirmLabel: t('project.delete') }))) return
            const id = await trashProject(project.id)
            nav('/')
            toast(t('project.movedToTrash'), { action: { label: t('common.undo'), onClick: () => void restoreFromTrash(id) } })
          }}><Trash2 size={16} aria-hidden />{t('project.delete')}</Button>
        </div>
      </Section>

      <ImportDialog open={importing} onClose={() => setImporting(false)} strategy={backupStrategy(t, t('projectSettings.importProject'))} />
      <CustomEntryDialog projectId={project.id} value={editing} onClose={() => setEditing(null)} />
    </div>
  )
}
