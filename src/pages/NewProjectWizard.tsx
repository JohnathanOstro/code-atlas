import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconEditor } from '@/components/projects/IconEditor'
import { Button } from '@/components/ui/Button'
import { Field, ProgressBar, Warning } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { LANGUAGES, TECH_BY_LANGUAGE, TOOLS } from '@/content/techCatalog'
import { ROADMAP_TEMPLATES, templateToFile } from '@/content/roadmapTemplates'
import { db, getMeta, setMeta } from '@/db/db'
import { suggestPackIds } from '@/db/cheatsheet'
import { parseLearningJson } from '@/db/learning'
import { createProject } from '@/db/projects'
import { parseRoadmapText } from '@/db/roadmap'
import { PROJECT_TYPES, type LearningPlanFile, type ProjectIcon, type ProjectType, type RoadmapFile } from '@/domain/schemas'
import { cx, errorMessage, isHttpUrl, splitLines, splitList, uniq } from '@/lib/utils'
import { ICON_COLORS } from '@/components/projects/ProjectIcon'

const STEPS = 6
type Start = 'blank' | 'template' | 'import' | 'duplicate'

interface Draft {
  step: number
  name: string; description: string; goal: string; type: ProjectType; icon: ProjectIcon; accent: string
  start: Start; templateId: string; duplicateFrom: string; roadmapName: string; roadmapText: string; learningText: string
  languages: string[]; technologies: string[]; tools: string[]
  localPath: string; commands: string; repoUrl: string; packIds: string[]; offered: string[]
  milestones: string; topics: string; firstTask: string
}
const BLANK: Draft = {
  step: 1, name: '', description: '', goal: '', type: 'custom', icon: { kind: 'default' }, accent: ICON_COLORS[0],
  start: 'blank', templateId: ROADMAP_TEMPLATES[0].id, duplicateFrom: '', roadmapName: '', roadmapText: '', learningText: '',
  languages: [], technologies: [], tools: [], localPath: '', commands: '', repoUrl: '', packIds: [], offered: [],
  milestones: '', topics: '', firstTask: '',
}
const DRAFT_KEY = 'wizardDraft'

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cx('chip h-8 cursor-pointer px-3', on && 'chip-info')}>{on && <Check size={12} aria-hidden />}{children}</button>
}

export default function NewProjectWizard() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const toast = useToast()
  const [d, setD] = useState<Draft>(BLANK)
  const [restored, setRestored] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [langQ, setLangQ] = useState('')
  const [techQ, setTechQ] = useState<Record<string, string>>({})
  const [custom, setCustom] = useState({ lang: '', tech: '', tool: '' })
  const headRef = useRef<HTMLHeadingElement>(null)
  const projects = useLiveQuery(() => db.projects.toArray(), [], [])
  const packs = useLiveQuery(() => db.cheatsheetPacks.toArray(), [], []).filter((p) => !p.id.startsWith('custom-'))
  const set = (patch: Partial<Draft>) => setD((s) => ({ ...s, ...patch }))

  // Draft preservation: saved locally as you go, restored when you come back.
  useEffect(() => {
    getMeta<Draft>(DRAFT_KEY).then((x) => { if (x && x.name !== undefined) { setD({ ...BLANK, ...x }); setRestored(!!(x.name || x.step > 1)) } setLoaded(true) })
  }, [])
  useEffect(() => {
    if (!loaded) return
    const timer = setTimeout(() => void setMeta(DRAFT_KEY, d), 400)
    return () => clearTimeout(timer)
  }, [d, loaded])
  useEffect(() => { headRef.current?.focus() }, [d.step])

  const stackNames = useMemo(() => [...d.languages, ...d.technologies, ...d.tools], [d.languages, d.technologies, d.tools])
  const suggested = useMemo(() => suggestPackIds(stackNames), [stackNames])
  const toggle = (key: 'languages' | 'technologies' | 'tools', v: string) => set({ [key]: d[key].includes(v) ? d[key].filter((x) => x !== v) : [...d[key], v] } as Partial<Draft>)

  const roadmapParsed = d.start === 'import' && d.roadmapText ? parseRoadmapText(d.roadmapName || 'x.json', d.roadmapText) : null
  const learningParsed = d.start === 'import' && d.learningText ? parseLearningJson(d.learningText) : null

  function validate(step: number): boolean {
    const e: Record<string, string> = {}
    if (step === 1 && !d.name.trim()) e.name = t('common.required')
    if (step === 2 && d.start === 'duplicate' && !d.duplicateFrom) e.duplicate = t('wizard.chooseProject')
    if (step === 2 && d.start === 'import' && ((roadmapParsed && !roadmapParsed.ok) || (learningParsed && !learningParsed.ok))) e.import = t('import.invalid')
    if (step === 4 && d.repoUrl.trim() && !isHttpUrl(d.repoUrl.trim())) e.repoUrl = t('project.badUrl')
    setErrors(e)
    return !Object.keys(e).length
  }
  function next() {
    if (!validate(d.step)) return
    if (d.step === 3) {
      const fresh = suggested.filter((id) => !d.offered.includes(id))
      set({ step: 4, packIds: uniq([...d.packIds, ...fresh]), offered: uniq([...d.offered, ...suggested]) })
    } else set({ step: d.step + 1 })
  }

  async function create() {
    if (!validate(1) || !validate(2) || !validate(4)) return
    setBusy(true)
    try {
      const tpl = ROADMAP_TEMPLATES.find((x) => x.id === d.templateId)
      const roadmap: RoadmapFile | undefined = d.start === 'template' && tpl ? templateToFile(tpl) : roadmapParsed?.ok ? roadmapParsed.value : undefined
      const learning: LearningPlanFile | undefined = learningParsed?.ok ? learningParsed.value : undefined
      const project = await createProject(
        { name: d.name, description: d.description || undefined, goal: d.goal || undefined, type: d.type, icon: d.icon, accent: d.accent, languages: d.languages, technologies: d.technologies, tools: d.tools, localPath: d.localPath || undefined, commands: splitLines(d.commands), repoUrl: d.repoUrl.trim() || undefined, packIds: d.packIds },
        { milestones: splitLines(d.milestones), topics: splitLines(d.topics), firstTask: d.firstTask },
        { roadmap, learning, duplicateFrom: d.start === 'duplicate' ? d.duplicateFrom : undefined },
      )
      await db.meta.delete(DRAFT_KEY)
      toast(t('wizard.created'), { kind: 'success' })
      nav(`/p/${project.id}`)
    } catch (er) {
      toast(errorMessage(er), { kind: 'error' })
      setBusy(false)
    }
  }

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'roadmap' | 'learning') => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const text = await f.text()
    if (kind === 'roadmap') set({ roadmapText: text, roadmapName: f.name })
    else set({ learningText: text })
  }

  const langs = LANGUAGES.filter((l) => l.toLowerCase().includes(langQ.toLowerCase()))
  const stepLabels = ['identity', 'type', 'stack', 'tools', 'plan', 'review'] as const

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-6">
      <div>
        <p className="small muted" aria-live="polite">{t('wizard.stepOf', { step: d.step, total: STEPS })}</p>
        <ProgressBar value={Math.round((d.step / STEPS) * 100)} label={t('wizard.progress')} />
        <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 small">{stepLabels.map((k, i) => <li key={k} aria-current={d.step === i + 1 ? 'step' : undefined} className={d.step === i + 1 ? 'font-semibold' : 'muted'}>{i + 1}. {t(`wizard.step.${k}`)}</li>)}</ol>
      </div>
      {restored && <Warning>{t('wizard.draftRestored')} <Button size="sm" className="ms-2" onClick={async () => { await db.meta.delete(DRAFT_KEY); setD(BLANK); setRestored(false) }}>{t('wizard.startOver')}</Button></Warning>}

      <section className="panel space-y-4" aria-labelledby="step-h">
        <h2 id="step-h" ref={headRef} tabIndex={-1}>{t(`wizard.step.${stepLabels[d.step - 1]}`)}</h2>

        {d.step === 1 && (
          <div className="space-y-3">
            <Field label={`${t('project.name')} *`} error={errors.name}><input className="input" data-autofocus value={d.name} aria-invalid={!!errors.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label={t('common.description')}><textarea className="input" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
            <Field label={t('project.goal')}><input className="input" value={d.goal} onChange={(e) => set({ goal: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('project.type')}><select className="input" value={d.type} onChange={(e) => set({ type: e.target.value as ProjectType })}>{PROJECT_TYPES.map((x) => <option key={x} value={x}>{t(`projectType.${x}`)}</option>)}</select></Field>
              <Field label={t('project.accent')}><input type="color" className="input p-1" value={d.accent} onChange={(e) => set({ accent: e.target.value })} /></Field>
            </div>
            <div><span className="label">{t('project.icon')}</span><IconEditor name={d.name || '?'} value={d.icon} onChange={(icon) => set({ icon })} /></div>
          </div>
        )}

        {d.step === 2 && (
          <div className="space-y-4">
            <fieldset><legend className="label">{t('project.type')}</legend>
              <div className="grid grid-cols-4 gap-2">{PROJECT_TYPES.map((x) => <Toggle key={x} on={d.type === x} onClick={() => set({ type: x })}>{t(`projectType.${x}`)}</Toggle>)}</div></fieldset>
            <fieldset className="space-y-2"><legend className="label">{t('wizard.startFrom')}</legend>
              {(['blank', 'template', 'import', 'duplicate'] as const).map((s) => (
                <label key={s} className="flex items-start gap-2"><input type="radio" name="start" className="mt-1" checked={d.start === s} onChange={() => set({ start: s })} />
                  <span><span className="font-medium">{t(`wizard.start.${s}`)}</span><span className="small muted block">{t(`wizard.start.${s}.hint`)}</span></span></label>
              ))}
            </fieldset>
            {d.start === 'template' && <Field label={t('roadmap.applyTemplate')}><select className="input" value={d.templateId} onChange={(e) => set({ templateId: e.target.value })}>{ROADMAP_TEMPLATES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
            {d.start === 'duplicate' && <Field label={t('wizard.duplicateOf')} error={errors.duplicate}><select className="input" value={d.duplicateFrom} onChange={(e) => set({ duplicateFrom: e.target.value })}><option value="">{t('common.none')}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}
            {d.start === 'import' && (
              <div className="space-y-3">
                {([['roadmap', d.roadmapText, roadmapParsed], ['learning', d.learningText, learningParsed]] as const).map(([k, txt, parsed]) => (
                  <div key={k} className="space-y-1">
                    <label className="btn cursor-pointer">{t(`wizard.chooseFile.${k}`)}<input type="file" className="sr-only" accept={k === 'roadmap' ? '.json,.csv' : '.json'} onChange={(e) => pickFile(e, k)} /></label>
                    {txt && parsed?.ok && <p className="small" role="status">✓ {t('wizard.fileValid')}</p>}
                    {parsed && !parsed.ok && <ul role="alert" className="small list-disc ps-5" style={{ color: 'var(--error-text)' }}>{parsed.errors.slice(0, 6).map((er, i) => <li key={i} className="code">{er}</li>)}</ul>}
                  </div>
                ))}
                {errors.import && <p role="alert" className="field-error">{errors.import}</p>}
              </div>
            )}
          </div>
        )}

        {d.step === 3 && (
          <div className="space-y-4">
            <div>
              <Field label={t('wizard.languages')}><input type="search" className="input" placeholder={t('wizard.searchLanguages')} value={langQ} onChange={(e) => setLangQ(e.target.value)} /></Field>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={t('wizard.languages')}>
                {uniq([...langs, ...d.languages.filter((l) => !LANGUAGES.includes(l))]).map((l) => <Toggle key={l} on={d.languages.includes(l)} onClick={() => toggle('languages', l)}>{l}</Toggle>)}
              </div>
              <div className="mt-2 flex gap-2"><input className="input max-w-xs" aria-label={t('wizard.customLanguage')} placeholder={t('wizard.customLanguage')} value={custom.lang} onChange={(e) => setCustom({ ...custom, lang: e.target.value })} />
                <Button onClick={() => { if (custom.lang.trim()) { set({ languages: uniq([...d.languages, custom.lang.trim()]) }); setCustom({ ...custom, lang: '' }) } }}>{t('common.add')}</Button></div>
            </div>
            {d.languages.map((l) => {
              const q = (techQ[l] ?? '').toLowerCase()
              return (
                <fieldset key={l} className="rounded-xl border p-3"><legend className="px-1 font-medium">{l}</legend>
                  <input type="search" className="input mb-2 max-w-xs" aria-label={t('wizard.searchTech', { language: l })} placeholder={t('wizard.searchTech', { language: l })} value={techQ[l] ?? ''} onChange={(e) => setTechQ({ ...techQ, [l]: e.target.value })} />
                  <div className="flex flex-wrap gap-1.5">{(TECH_BY_LANGUAGE[l] ?? []).filter((x) => x.toLowerCase().includes(q)).map((x) => <Toggle key={x} on={d.technologies.includes(x)} onClick={() => toggle('technologies', x)}>{x}</Toggle>)}
                    {!(TECH_BY_LANGUAGE[l] ?? []).length && <span className="small muted">{t('wizard.noSuggestions')}</span>}</div>
                </fieldset>
              )
            })}
            <div><Field label={t('wizard.customTech')}><div className="flex gap-2"><input className="input max-w-xs" value={custom.tech} onChange={(e) => setCustom({ ...custom, tech: e.target.value })} />
              <Button onClick={() => { if (custom.tech.trim()) { set({ technologies: uniq([...d.technologies, ...splitList(custom.tech)]) }); setCustom({ ...custom, tech: '' }) } }}>{t('common.add')}</Button></div></Field>
              <div className="mt-2 flex flex-wrap gap-1.5">{d.technologies.filter((x) => !Object.values(TECH_BY_LANGUAGE).flat().includes(x)).map((x) => <Toggle key={x} on onClick={() => toggle('technologies', x)}>{x}</Toggle>)}</div></div>
            {!!suggested.length && <p className="small muted">{t('wizard.packsSuggested', { names: packs.filter((p) => suggested.includes(p.id)).map((p) => p.name).join(', ') })}</p>}
          </div>
        )}

        {d.step === 4 && (
          <div className="space-y-4">
            <div><span className="label">{t('project.tools')}</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('project.tools')}>{uniq([...TOOLS, ...d.tools]).map((x) => <Toggle key={x} on={d.tools.includes(x)} onClick={() => toggle('tools', x)}>{x}</Toggle>)}</div>
              <div className="mt-2 flex gap-2"><input className="input max-w-xs" aria-label={t('wizard.customTool')} placeholder={t('wizard.customTool')} value={custom.tool} onChange={(e) => setCustom({ ...custom, tool: e.target.value })} />
                <Button onClick={() => { if (custom.tool.trim()) { set({ tools: uniq([...d.tools, custom.tool.trim()]) }); setCustom({ ...custom, tool: '' }) } }}>{t('common.add')}</Button></div></div>
            <Field label={t('project.localPath')}><input className="input code" dir="ltr" value={d.localPath} onChange={(e) => set({ localPath: e.target.value })} /></Field>
            <Field label={t('project.commands')} hint={t('project.commandsHint')}><textarea className="input code" dir="ltr" value={d.commands} onChange={(e) => set({ commands: e.target.value })} /></Field>
            <Field label={t('project.repoUrl')} hint={t('wizard.repoHint')} error={errors.repoUrl}><input className="input code" dir="ltr" placeholder="https://github.com/…" value={d.repoUrl} aria-invalid={!!errors.repoUrl} onChange={(e) => set({ repoUrl: e.target.value })} /></Field>
            <fieldset><legend className="label">{t('wizard.packs')}</legend>
              <div className="grid grid-cols-2 gap-1.5">{packs.map((p) => (
                <label key={p.id} className="check rounded-xl bg-elevated px-3 py-2"><input type="checkbox" checked={d.packIds.includes(p.id)} onChange={(e) => set({ packIds: e.target.checked ? [...d.packIds, p.id] : d.packIds.filter((i) => i !== p.id) })} />{p.name}{suggested.includes(p.id) && <span className="chip chip-info">{t('wizard.suggested')}</span>}</label>))}</div></fieldset>
          </div>
        )}

        {d.step === 5 && (
          <div className="space-y-3">
            <p className="muted">{t('wizard.planHint')}</p>
            <Field label={t('wizard.milestones')} hint={t('learning.onePerLine')}><textarea className="input" value={d.milestones} onChange={(e) => set({ milestones: e.target.value })} /></Field>
            <Field label={t('wizard.topics')} hint={t('learning.onePerLine')}><textarea className="input" value={d.topics} onChange={(e) => set({ topics: e.target.value })} /></Field>
            <Field label={t('wizard.firstTask')}><input className="input" value={d.firstTask} onChange={(e) => set({ firstTask: e.target.value })} /></Field>
          </div>
        )}

        {d.step === 6 && (
          <dl className="grid grid-cols-[170px_1fr] gap-x-4 gap-y-2">
            {([
              [t('project.name'), d.name], [t('common.description'), d.description || '—'], [t('project.goal'), d.goal || '—'], [t('project.type'), t(`projectType.${d.type}`)],
              [t('wizard.startFrom'), t(`wizard.start.${d.start}`)], [t('project.languages'), d.languages.join(', ') || '—'], [t('project.technologies'), d.technologies.join(', ') || '—'],
              [t('project.tools'), d.tools.join(', ') || '—'], [t('project.localPath'), d.localPath || '—'], [t('project.repoUrl'), d.repoUrl || '—'],
              [t('wizard.packs'), packs.filter((p) => d.packIds.includes(p.id)).map((p) => p.name).join(', ') || '—'],
              [t('wizard.milestones'), splitLines(d.milestones).join(', ') || '—'], [t('wizard.topics'), splitLines(d.topics).join(', ') || '—'], [t('wizard.firstTask'), d.firstTask || '—'],
            ] as const).map(([k, v]) => <div key={k} className="contents"><dt className="muted">{k}</dt><dd className="break-words">{v}</dd></div>)}
          </dl>
        )}
      </section>

      <div className="flex justify-between">
        <Button onClick={() => (d.step === 1 ? nav('/') : set({ step: d.step - 1 }))}>{d.step === 1 ? t('common.cancel') : t('common.back')}</Button>
        {d.step < STEPS ? <Button variant="primary" onClick={next}>{t('common.next')}</Button> : <Button variant="primary" disabled={busy} onClick={create}>{t('wizard.create')}</Button>}
      </div>
    </div>
  )
}
