import { db } from './db'
import { ensurePremadePacks } from './cheatsheet'
import { requestPersistentStorage } from './persistence'
import { seedDemoIfFirstRun } from './seed'

export async function initApp(): Promise<void> {
  await db.open()
  await ensurePremadePacks()
  await seedDemoIfFirstRun()
  void requestPersistentStorage() // optional and non-blocking; never a replacement for backups
}
