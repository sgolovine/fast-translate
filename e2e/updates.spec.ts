import { expect, test as base, type Page } from '@playwright/test'
import packageJson from '../package.json' with { type: 'json' }
import type { Release } from '../src/lib/update/types.ts'
import { startSite } from './site.ts'

const release = (version: string, note?: string): Release => ({
  version,
  date: '2026-12-22',
  notes: { new: note ? [note] : [], improved: [], fixed: [] },
})
const FIRST = [release(packageJson.version, 'The first version.')]
const SECOND = [release('90.0.0', 'The second version.'), ...FIRST]
const THIRD = [release('91.0.0', 'The third version.'), ...SECOND]
// Side by side: they mostly wait, each on a site of its own.
base.describe.configure({ mode: 'parallel' })

/** How long a sheet that must not open gets to open anyway. */
const ABSENT_MS = 5000

const test = base.extend<{ site: Awaited<ReturnType<typeof startSite>> }>({
  site: async ({}, use) => {
    const site = await startSite(packageJson.version, FIRST)
    await use(site)
    site.close()
  },
})

const offer = (page: Page) => page.getByRole('dialog', { name: 'Update ready' })

/** What the app does when the user comes back to it. */
const resume = (page: Page) =>
  page.evaluate(() => void document.dispatchEvent(new Event('visibilitychange')))

async function absent(page: Page) {
  await page.waitForTimeout(ABSENT_MS)
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test.beforeEach(async ({ page, site }) => {
  await page.goto(site.url)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
})

test('offers a new version, installs it and does not tell it twice', async ({ page, site }) => {
  site.deploy(SECOND)
  await resume(page)
  await expect(offer(page)).toContainText('The second version.')
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Update now' }).click()
  await reloaded
  await absent(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByText('Version 90.0.0')).toBeVisible()
  await page.getByRole('button', { name: "What's new" }).click()
  await expect(page.getByRole('dialog', { name: "What's new" })).toContainText(
    'The second version.',
  )
})

test('Later puts off that version, not the next', async ({ page, site }) => {
  site.deploy(SECOND)
  await resume(page)
  await expect(offer(page)).toContainText('90.0.0')
  await page.getByRole('button', { name: 'Later' }).click()
  await resume(page)
  await absent(page)

  // Looking for it brings it back.
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Check for update' }).click()
  await expect(offer(page)).toContainText('90.0.0')
  await page.getByRole('button', { name: 'Later' }).click()

  site.deploy(THIRD)
  await resume(page)
  await expect(offer(page)).toContainText('91.0.0')
})

test('waits while a text is half typed', async ({ page, site }) => {
  const textBox = page.getByRole('button', { name: /^Text to translate/ })
  await textBox.click()
  await page.getByLabel('Text to translate').fill('Hello')
  await page.getByRole('button', { name: 'Close' }).click()
  site.deploy(SECOND)
  await resume(page)
  await absent(page)
  await textBox.click()
  await page.getByLabel('Text to translate').fill('')
  // Nor does it open over the editor.
  await page.waitForTimeout(ABSENT_MS)
  await expect(offer(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(offer(page)).toBeVisible()
})

test('tells what changed after an update installed itself, once', async ({
  page,
  site,
  context,
}) => {
  site.deploy(SECOND)
  await resume(page)
  await page.waitForFunction(async () =>
    Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
  )
  await page.close()
  // The browser activates the waiting version once no page uses the old one.
  await new Promise((resolve) => setTimeout(resolve, 1500))
  page = await context.newPage()
  await page.goto(site.url)
  const updated = page.getByRole('dialog', { name: 'Fast Translate was updated' })
  await expect(updated).toContainText('The second version.')
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await absent(page)
})
