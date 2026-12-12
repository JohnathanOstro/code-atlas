import { CheatSheetView } from '@/components/projects/CheatSheetView'
import { useProjectCtx } from '@/components/projects/ProjectContext'

export default function ProjectCheatSheetPage() {
  const { project } = useProjectCtx()
  return <CheatSheetView project={project} />
}
