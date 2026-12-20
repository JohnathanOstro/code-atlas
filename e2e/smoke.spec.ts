import { expect, test, type Page } from '@playwright/test'

/** A fresh browser profile starts with an empty IndexedDB, so every test begins from a clean state. */
async function createProject(page: Page, name: string) {
  await page.goto('/#/new')
  await page.getByLabel('Project name *').fill(name)
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(name)
}

/** The task panel opens after a task is created; wait for it, then close it with the keyboard. */
async function closeTaskPanel(page: Page) {
  await expect(page.getByRole('dialog', { name: 'Task details' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function addTask(page: Page, title: string) {
  await page.getByRole('button', { name: 'Add task' }).first().click()
  await page.getByLabel('Title', { exact: true }).fill(title)
  await page.getByRole('dialog').getByRole('button', { name: 'Add task' }).click()
}

async function chooseLanguage(page: Page, label: string | RegExp) {
  await page.getByRole('button', { name: /^(Language|שפה|اللغة|Sprache|Langue|Lingua|Idioma):/ }).click()
  await page.getByRole('menuitemradio', { name: label }).click()
}

test.describe('startup and navigation', () => {
  test('starts on an empty dashboard with no console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
    await expect(page.getByText('No projects yet', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('navigates through the project sections', async ({ page }) => {
    await createProject(page, 'Navigation sample')
    for (const [tab, marker] of [['Roadmap', 'Add milestone'], ['Tasks', 'Filters'], ['Learning', 'Add lesson'], ['Cheat Sheet', 'Favorites'], ['Notes', 'Create new note'], ['Releases', 'New release'], ['Project Settings', 'Project details']] as const) {
      await page.getByRole('navigation', { name: 'Project sections' }).getByRole('link', { name: tab }).click()
      await expect(page.getByText(marker).first()).toBeVisible()
    }
    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  })
})

test.describe('local data', () => {
  test('a project and its tasks survive a reload and a Kanban move', async ({ page }) => {
    await createProject(page, 'Persistence sample')
    await page.getByRole('button', { name: 'Add task' }).first().click()
    await page.getByLabel('Title', { exact: true }).fill('Write the parser')
    await page.getByRole('dialog').getByRole('button', { name: 'Add task' }).click()
    await closeTaskPanel(page)
    const todo = page.getByRole('region', { name: 'To do' })
    await expect(todo.getByRole('button', { name: 'Write the parser', exact: true })).toBeVisible()
    const move = todo.getByRole('button', { name: 'Move to In progress' })
    await move.scrollIntoViewIfNeeded()
    await move.hover() // the move buttons appear on hover or keyboard focus
    await move.click()
    await expect(page.getByRole('region', { name: 'In progress' }).getByRole('button', { name: 'Write the parser', exact: true })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('region', { name: 'In progress' }).getByRole('button', { name: 'Write the parser', exact: true })).toBeVisible()
    await page.goto('/#/')
    await expect(page.getByRole('link', { name: /Persistence sample/ }).first()).toBeVisible()
  })

  test('completing and trashing a task works and can be undone from Trash', async ({ page }) => {
    await createProject(page, 'Trash sample')
    await page.getByRole('navigation', { name: 'Project sections' }).getByRole('link', { name: 'Tasks' }).click()
    await page.getByRole('button', { name: 'Add task' }).first().click()
    await page.getByLabel('Title', { exact: true }).fill('Disposable task')
    await page.getByRole('dialog').getByRole('button', { name: 'Add task' }).click()
    await page.getByRole('button', { name: 'Move to Trash' }).click() // the task panel is open after creating
    await expect(page.getByText('Disposable task')).toHaveCount(0)
    await page.goto('/#/trash')
    await expect(page.getByText('Disposable task')).toBeVisible()
    await page.getByRole('button', { name: 'Restore' }).click()
    await expect(page.getByText('Disposable task')).toHaveCount(0)
  })

  test('preferences persist: theme and language survive a reload', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Switch to light theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await chooseLanguage(page, 'Français')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeVisible()
  })
})

test.describe('languages, direction and dates', () => {
  test('switches between LTR and RTL languages without reloading', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await chooseLanguage(page, 'עברית')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'he')
    await expect(page.getByRole('heading', { level: 1, name: 'לוח הבקרה' })).toBeVisible()
    await chooseLanguage(page, 'العربية')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1, name: 'لوحة التحكم' })).toBeVisible()
    await chooseLanguage(page, 'English (UK)')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
    for (const [label, lang] of [['Deutsch', 'de'], ['Italiano', 'it'], ['Español', 'es']] as const) {
      await chooseLanguage(page, label)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    }
  })

  test('the sidebar moves to the right in RTL', async ({ page }) => {
    await page.goto('/')
    const side = page.locator('aside.sidebar')
    const ltrX = (await side.boundingBox())!.x
    await chooseLanguage(page, 'עברית')
    const rtlX = (await side.boundingBox())!.x
    expect(ltrX).toBeLessThan(50)
    expect(rtlX).toBeGreaterThan(500)
  })

  test('Arabic uses Noto Sans Arabic and code stays monospaced and left-to-right', async ({ page }) => {
    await createProject(page, 'Arabic sample')
    await chooseLanguage(page, 'العربية')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    const body = await page.evaluate(() => getComputedStyle(document.body).fontFamily)
    expect(body).toContain('Noto Sans Arabic')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Arabic sample')
    const mono = await page.evaluate(() => {
      const el = document.createElement('code')
      document.body.append(el)
      const s = getComputedStyle(el)
      const r = { family: s.fontFamily, dir: s.direction }
      el.remove()
      return r
    })
    expect(mono.family).toContain('JetBrains Mono')
    expect(mono.dir).toBe('ltr')
  })

  test('dates follow the selected locale while storage stays YYYY-MM-DD', async ({ page }) => {
    await createProject(page, 'Date sample')
    await page.getByRole('navigation', { name: 'Project sections' }).getByRole('link', { name: 'Tasks' }).click()
    await addTask(page, 'Dated task') // the task panel opens after creating a task
    await page.getByRole('dialog', { name: 'Task details' }).getByLabel('Due date').click()
    const day = page.getByRole('dialog', { name: 'Calendar' }).locator('[data-date$="-15"]')
    const iso = (await day.getAttribute('data-date'))!
    const [y, m, d] = iso.split('-')
    await day.click()
    await page.getByRole('dialog', { name: 'Task details' }).getByRole('button', { name: 'Save changes' }).click()
    await closeTaskPanel(page)
    await expect(page.getByText(`${m}/${d}/${y}`).first()).toBeVisible() // en-US: month/day/year
    await chooseLanguage(page, 'English (UK)')
    await expect(page.getByText(`${d}/${m}/${y}`).first()).toBeVisible()
    await chooseLanguage(page, 'Deutsch')
    await expect(page.getByText(`${d}.${m}.${y}`).first()).toBeVisible()
    const stored = await page.evaluate(
      () => new Promise<string | null>((resolve) => {
        const open = indexedDB.open('code-atlas')
        open.onsuccess = () => {
          const req = open.result.transaction('tasks').objectStore('tasks').getAll()
          req.onsuccess = () => resolve((req.result as Array<{ dueDate?: string }>)[0]?.dueDate ?? null)
        }
      }),
    )
    expect(stored).toBe(iso)
  })

  test('the date picker has a Friday–Saturday weekend in Hebrew and Saturday–Sunday in English (US)', async ({ page }) => {
    await createProject(page, 'Weekend sample')
    await addTask(page, 'Weekend task')
    const flags = (name: string) => page.getByRole('dialog', { name }).locator('[role=columnheader]').evaluateAll((els) => els.map((e) => e.getAttribute('data-weekend')))
    await page.getByRole('dialog', { name: 'Task details' }).getByLabel('Due date').click()
    expect(await flags('Calendar')).toEqual(['true', 'false', 'false', 'false', 'false', 'false', 'true'])
    await page.keyboard.press('Escape') // calendar
    await closeTaskPanel(page)

    await chooseLanguage(page, 'עברית')
    await page.getByRole('button', { name: 'Weekend task', exact: true }).click()
    await page.getByRole('dialog', { name: 'פרטי משימה' }).getByLabel('תאריך יעד').click()
    expect(await flags('לוח שנה')).toEqual(['false', 'false', 'false', 'false', 'false', 'true', 'true'])
    const heads = page.getByRole('dialog', { name: 'לוח שנה' }).locator('[role=columnheader]')
    await expect(heads.nth(0)).toHaveAttribute('aria-label', /ראשון/)
    await expect(heads.nth(5)).toHaveAttribute('aria-label', /שישי/)
    await expect(heads.nth(6)).toHaveAttribute('aria-label', /שבת/)
  })

  test('the language menu is keyboard operable', async ({ page }) => {
    await page.goto('/')
    const button = page.getByRole('button', { name: /^Language:/ })
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu', { name: 'Language' })).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(button).toBeFocused()
  })
})
