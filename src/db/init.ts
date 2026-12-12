import { db } from './db'
import { ensurePremadePacks } from './cheatsheet'
import { seedDemoIfFirstRun } from './seed'

export async function initApp(): Promise<void> {
  await db.open()
  await ensurePremadePacks()
  await seedDemoIfFirstRun()
}
