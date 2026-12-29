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

test('searches translations in both languages', async ({ page }) => {
  const items = page.getByRole('list', { name: 'Translations' }).getByRole('listitem')
  const search = page.getByRole('searchbox', { name: 'Search translations' })

  await search.fill('dia')
  await expect(items).toHaveCount(1)
  await expect(items).toContainText('Good morning')
  await search.fill('sentence')
  await expect(items).toHaveCount(1)
  await expect(items).toContainText(LONG_EN)
  await search.fill('xyz')
  await expect(items).toHaveCount(0)
  await expect(page.getByText('No translations found.')).toBeVisible()

  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(items).toHaveCount(2)
  await expect(search).toBeFocused()
})

test('the header fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.getByRole('searchbox').fill('dia')
  const settings = (await page.getByRole('link', { name: 'Settings' }).boundingBox())!
  expect(settings.x + settings.width).toBeLessThanOrEqual(320 - 12)
  const search = (await page.getByRole('searchbox').boundingBox())!
  expect(search.x + search.width).toBeLessThan(settings.x)
  expect(search.width).toBeGreaterThan(150)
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

test('stays above the keyboard when iOS pans the page', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Emulating the safe area needs CDP.')
  await page.setViewportSize({ width: 393, height: 852 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } })
  // Playwright has no on-screen keyboard, so fake the viewport iOS reports with one.
  await page.addInitScript(() => {
    const viewport = Object.assign(new EventTarget(), { scale: 1, height: 852, offsetTop: 0 })
    Object.defineProperty(window, 'visualViewport', { value: viewport })
  })
  await page.reload()
  const setViewport = (type: string, height: number, offsetTop: number) =>
    page.evaluate(
      ([type, height, offsetTop]) => {
        Object.assign(window.visualViewport!, { height, offsetTop })
        window.visualViewport!.dispatchEvent(new Event(type))
      },
      [type, height, offsetTop] as const,
    )
  const bottom = (selector: string) =>
    page.locator(selector).evaluate((e) => e.getBoundingClientRect().bottom)

  await page.getByLabel('Text to translate').focus()
  await expect.poll(() => bottom('.controls')).toBe(852 - 34 - 12)
  await setViewport('resize', 472, 0)
  expect(await bottom('.controls')).toBe(472 - 12)
  // The pan can come after the resize.
  await setViewport('scroll', 472, 200)
  expect(await bottom('.controls')).toBe(200 + 472 - 12)
  // A stale offset must not move the app once the keyboard is closed.
  await setViewport('resize', 852, 24)
  expect(await bottom('.controls')).toBe(852 - 34 - 12)
})

test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 852 } })

  test('searching hides the composer until the keyboard closes', async ({ page }) => {
    const composer = page.getByLabel('Text to translate')
    const search = page.getByRole('searchbox')
    await composer.fill('Hello')
    await search.tap()
    await expect(composer).toBeHidden()
    await search.fill('dia')
    await search.press('Enter')
    await expect(composer).toBeVisible()
    await expect(composer).toHaveValue('Hello')
    await expect(search).toHaveValue('dia')
  })
})
