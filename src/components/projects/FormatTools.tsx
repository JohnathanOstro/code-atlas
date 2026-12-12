import { Download, FileText, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Feedback'
import { FORMATS, type FormatKind } from '@/content/formats'
import { copyText, downloadText } from '@/lib/utils'

/** Schema, template, format guide and AI prompt for roadmap or learning-plan files. */
export function FormatTools({ kind }: { kind: FormatKind }) {
  const { t } = useTranslation()
  const toast = useToast()
  const f = FORMATS[kind]
  return (
    <div className="flex flex-wrap gap-2">
      {([['schema', f.schema], ['template', f.template], ['guide', f.guide]] as const).map(([key, file]) => (
        <Button key={key} size="sm" onClick={() => downloadText(file.name, file.text, file.mime)}>
          {key === 'guide' ? <FileText size={16} aria-hidden /> : <Download size={16} aria-hidden />}
          {t(`formats.${key}`)}
        </Button>
      ))}
      <Button
        size="sm"
        onClick={async () => toast((await copyText(f.prompt)) ? t('formats.promptCopied') : t('common.copyFailed'))}
      >
        <Sparkles size={16} aria-hidden />
        {t('formats.aiPrompt')}
      </Button>
    </div>
  )
}
