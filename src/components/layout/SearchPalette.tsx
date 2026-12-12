import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Modal } from '@/components/ui/Modal'
import { searchAll, type SearchHit } from '@/db/search'
import { cx } from '@/lib/utils'

/** Global search (Ctrl+K / Cmd+K). Results navigate straight to the matching item. */
export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    if (open) {
      setQ('')
      setHits([])
    }
  }, [open])
  useEffect(() => {
    let live = true
    const timer = setTimeout(() => {
      searchAll(q).then((r) => {
        if (live) {
          setHits(r)
          setIdx(0)
        }
      })
    }, 120)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [q])

  const go = (h: SearchHit) => {
    onClose()
    nav(h.href)
  }

  return (
    <Modal open={open} onClose={onClose} title={t('search.title')} dismissOnBackdrop>
      <input
        className="input"
        type="search"
        role="combobox"
        aria-expanded
        aria-controls="search-results"
        aria-label={t('search.title')}
        placeholder={t('search.placeholder')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setIdx((i) => Math.min(hits.length - 1, i + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setIdx((i) => Math.max(0, i - 1))
          } else if (e.key === 'Enter' && hits[idx]) {
            e.preventDefault()
            go(hits[idx])
          }
        }}
      />
      <ul id="search-results" role="listbox" className="mt-3 max-h-80 space-y-1 overflow-auto">
        {hits.map((h, i) => (
          <li key={`${h.kind}-${h.id}-${i}`} role="option" aria-selected={i === idx}>
            <button type="button" className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start', i === idx && 'bg-elevated')} onMouseEnter={() => setIdx(i)} onClick={() => go(h)}>
              <span className="chip shrink-0">{t(`search.kind.${h.kind}`)}</span>
              <span className="min-w-0 flex-1 truncate">{h.title}</span>
              {h.subtitle && <span className="small muted max-w-40 truncate">{h.subtitle}</span>}
            </button>
          </li>
        ))}
      </ul>
      {q.trim() && !hits.length && <p className="small muted py-3 text-center">{t('search.none')}</p>}
    </Modal>
  )
}
