import { expect, test } from '@playwright/test'

const LONG_EN = 'This is a long sentence that cannot fit on a single line of a card. '.repeat(3).trim()
const LONG_PT = 'Esta é uma frase longa que não cabe em uma única linha de um cartão. '.repeat(3).trim()

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (history) => localStorage.getItem('history') ?? localStorage.setItem('history', history),
    JSON.stringify([
      { id: 'a', en: LONG_EN, pt: LONG_PT },
      { id: 'b', en: 'Good morning', pt: 'Bom dia' },
    ]),
  )
  await page.goto('/')
})

test('asks for a model before translating', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Translation model needed' })).toBeVisible()
  await page.getByLabel('Text to translate').fill('Hello')
  await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeDisabled()
  // A draft survives a visit to Settings.
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('link', { name: 'Back' }).click()
  await expect(page.getByLabel('Text to translate')).toHaveValue('Hello')
})

test('cards truncate, expand, swap languages and delete', async ({ page }) => {
  const items = page.getByRole('list', { name: 'Translations' }).getByRole('listitem')
  const other = items.first().locator('.other')
  const clipped = () => other.evaluate((e) => e.scrollWidth > e.clientWidth)

  await expect(other).toHaveText(LONG_EN)
  expect(await clipped()).toBe(true)
  await items.first().locator('.card-text').click()
  expect(await clipped()).toBe(false)

  await page.getByRole('button', { name: 'English to Portuguese' }).click()
  await expect(other).toHaveText(LONG_PT)

  // Opening another card closes the first.
  await items.last().locator('.card-text').click()
  await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(1)
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (text) => void (document.title = text)
  })
  await page.getByRole('button', { name: 'Copy' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.title()).toBe('Good morning')

  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(items).toHaveCount(1)
  await page.reload()
  await expect(items).toHaveCount(1)
})

test('checks for updates', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByText(/Version \d+\.\d+\.\d+ \(\w+\)/)).toBeVisible()
  await page.getByRole('button', { name: 'Check for update' }).click()
  await expect(page.getByText("You're up to date.")).toBeVisible()
  // Playwright's offline mode doesn't reach service worker update requests.
  await page.evaluate(() => {
    ServiceWorkerRegistration.prototype.update = () => Promise.reject(new TypeError('offline'))
  })
  await page.getByRole('button', { name: 'Check for update' }).click()
  await expect(page.getByRole('alert')).toContainText("Couldn't check for updates")
})
