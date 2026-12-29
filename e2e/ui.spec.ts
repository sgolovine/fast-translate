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
})

test('the settings menu opens above the text box and closes', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Settings' })
  const menu = page.getByRole('dialog', { name: 'Settings' })
  await page.getByLabel('Text to translate').fill('Hello')
  await button.click()
  await expect(menu).toContainText('Translation model not downloaded')
  await expect(menu.getByRole('button', { name: 'Clear model' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(button).toBeFocused()

  // The tap that closes it does nothing else.
  await button.click()
  const card = page.locator('.card-text').first()
  const { x, y } = (await card.boundingBox())!
  await page.mouse.click(x + 5, y + 5)
  await expect(menu).toHaveCount(0)
  await expect(card).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByLabel('Text to translate')).toHaveValue('Hello')
})

test('the text box grows with the text, up to a limit', async ({ page }) => {
  const input = page.getByLabel('Text to translate')
  const height = () => input.evaluate((e) => e.clientHeight)
  const empty = await height()
  await input.fill('1\n2')
  expect(await height()).toBe(empty)
  await input.fill('1\n2\n3\n4')
  const four = await height()
  expect(four).toBeGreaterThan(empty)
  expect(await input.evaluate((e) => e.scrollHeight)).toBe(four)
  await input.fill('1\n'.repeat(30))
  expect(await height()).toBeLessThan(empty * 3)
  await input.fill('')
  expect(await height()).toBe(empty)
})

test('the controls fit a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const fits = () => page.locator('.controls').evaluate((e) => e.scrollWidth <= e.clientWidth)
  expect(await fits()).toBe(true)
  // Whatever the font.
  await page.addStyleTag({ content: '.switch { letter-spacing: 0.2em }' })
  expect(await fits()).toBe(true)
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
  // The old address of Settings, where an update from an older version reloads.
  await page.goto('/settings')
  await expect(page).toHaveURL('/')
  await page.getByRole('button', { name: 'Settings' }).click()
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
  await expect.poll(() => bottom('.composer')).toBe(852 - 34 - 12)
  await setViewport('resize', 472, 0)
  expect(await bottom('.composer')).toBe(472 - 12)
  // The pan can come after the resize.
  await setViewport('scroll', 472, 200)
  expect(await bottom('.composer')).toBe(200 + 472 - 12)
  // A stale offset must not move the app once the keyboard is closed.
  await setViewport('resize', 852, 24)
  expect(await bottom('.composer')).toBe(852 - 34 - 12)
})
