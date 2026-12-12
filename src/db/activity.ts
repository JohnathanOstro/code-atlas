import { db } from './db'
import { nowIso, uid } from '@/lib/utils'

/** Activity timestamps are stored as full ISO UTC strings and shown in local time by the UI. */
export async function logActivity(
  projectId: string,
  entityType: string,
  entityId: string,
  type: string,
  data?: Record<string, unknown>,
): Promise<void> {
  await db.activity.add({ id: uid(), projectId, entityType, entityId, type, at: nowIso(), data })
}
