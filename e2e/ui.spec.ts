import { expect, test, type Page } from '@playwright/test'

const LONG_EN = 'This is a long sentence that cannot fit on a single line of a card. '.repeat(3).trim()
const LONG_PT = 'Esta é uma frase longa que não cabe em uma única linha de um cartão. '.repeat(3).trim()

/** The box on the main screen, which opens the editor. */
const textBox = (page: Page) => page.getByRole('button', { name: /^Text to translate/ })
const editor = (page: Page) => page.getByRole('dialog', { name: 'Translate text' })
const input = (page: Page) => editor(page).getByLabel('Text to translate')
const cards = (page: Page) =>
  page.getByRole('list', { name: 'Translations' }).getByRole('listitem')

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
  await textBox(page).click()
  await input(page).fill('Hello')
  await expect(
    editor(page).getByRole('button', { name: 'Translate', exact: true }),
  ).toBeDisabled()
  await expect(editor(page)).toContainText('download the translation model first')
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeDisabled()
  // A draft survives a visit to Settings.
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('link', { name: 'Back' }).click()
  await expect(textBox(page)).toContainText('Hello')
})

test.describe('with a model', () => {
  test.beforeEach(async ({ page }) => {
    // Stands in for the 240 MB of models: answers in capitals after a moment, and fails on "fail".
    await page.addInitScript(() => {
      class FakeWorker {
        onmessage?: (event: { data: unknown }) => void
        postMessage({ id, request }: { id: number; request: { type: string; text?: string } }) {
          const { type, text } = request
          const data =
            text === 'fail'
              ? { id, type: 'error', message: 'It failed.' }
              : { id, type: 'done', value: type === 'translate' ? text!.toUpperCase() : true }
          setTimeout(() => this.onmessage?.({ data }), type === 'translate' ? 500 : 0)
        }
        terminate() {}
      }
      Object.assign(window, { Worker: FakeWorker })
    })
    await page.reload()
  })

  test('translates in the full-screen editor', async ({ page }) => {
    await textBox(page).click()
    await expect(input(page)).toBeFocused()
    const { width, height } = page.viewportSize()!
    const translate = editor(page).getByRole('button', { name: 'Translate', exact: true })
    expect((await editor(page).boundingBox())!.height).toBe(height)
    expect((await translate.boundingBox())!.width).toBe(Math.min(width, 640) - 24)

    await input(page).fill('fail')
    await translate.click()
    await expect(editor(page).getByRole('alert')).toHaveText('It failed.')
    await expect(input(page)).toHaveValue('fail')

    await input(page).fill('Good night')
    await translate.click()
    await expect(editor(page).getByRole('button', { name: 'Translating…' })).toBeDisabled()
    await expect(editor(page)).toBeHidden()
    await expect(cards(page).first()).toContainText('GOOD NIGHT')
    await expect(textBox(page)).toContainText('Type in English')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('keeps the text of a closed editor, to edit or translate', async ({ page }) => {
    await textBox(page).click()
    await page.keyboard.type('Good')
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(editor(page)).toBeHidden()
    await expect(textBox(page)).toContainText('Good')

    // Typing carries on at the end.
    await textBox(page).click()
    await page.keyboard.type(' night')
    await page.keyboard.press('Escape')
    await expect(editor(page)).toBeHidden()

    await page.getByRole('button', { name: 'Translate', exact: true }).click()
    await expect(cards(page).first()).toContainText('GOOD NIGHT')
    await expect(textBox(page)).toContainText('Type in English')
  })

  test('Enter translates and Shift+Enter starts a line', async ({ page }) => {
    await textBox(page).click()
    await page.keyboard.type('One')
    await page.keyboard.press('Shift+Enter')
    await page.keyboard.type('two')
    await expect(input(page)).toHaveValue('One\ntwo')
    await page.keyboard.press('Enter')
    await expect(editor(page)).toBeHidden()
    await expect(cards(page).first()).toContainText('ONE')
  })

  test('follows the typed language once typing pauses', async ({ page }) => {
    const direction = page.locator('.switch')
    await expect(direction).toHaveAttribute('data-target', 'pt')
    await textBox(page).click()
    // Takes longer than the pause it waits for, so only the keystrokes hold it back.
    await page.keyboard.type('tomar', { delay: 300 })
    expect(await direction.getAttribute('data-target')).toBe('pt')
    await expect(direction).toHaveAttribute('data-target', 'en')

    await input(page).fill('work')
    await expect(direction).toHaveAttribute('data-target', 'pt')
    // Could be either language.
    await input(page).fill('hospital')
    await page.waitForTimeout(900)
    await expect(direction).toHaveAttribute('data-target', 'pt')
  })

  test('detects the language when translating before a pause', async ({ page }) => {
    await textBox(page).click()
    await input(page).fill('tomar')
    await input(page).press('Enter')
    await expect(cards(page).first().locator('.other')).toHaveText('tomar')
    await expect(cards(page).first().locator('.selected')).toHaveText('TOMAR')
    await expect(cards(page).first().locator('.selected')).toHaveAttribute('lang', 'en')
    await expect(page.locator('.switch')).toHaveAttribute('data-target', 'en')
  })

  test('a late detection keeps the error of a failed translation', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('target', 'en'))
    await page.reload()
    await expect(page.locator('.switch')).toHaveAttribute('data-target', 'en')
    await textBox(page).click()
    await input(page).fill('fail')
    await input(page).press('Enter')
    await expect(editor(page).getByRole('alert')).toHaveText('It failed.')
    await page.waitForTimeout(900)
    await expect(editor(page).getByRole('alert')).toHaveText('It failed.')
  })

  test('swapping by hand wins until the text is cleared', async ({ page }) => {
    const direction = page.locator('.switch')
    await textBox(page).click()
    await input(page).fill('tomar')
    await expect(direction).toHaveAttribute('data-target', 'en')
    await page.getByRole('button', { name: 'Close' }).click()
    await direction.click()
    await textBox(page).click()
    await page.keyboard.type(' banho')
    await page.waitForTimeout(900)
    await expect(direction).toHaveAttribute('data-target', 'pt')

    await input(page).fill('')
    await input(page).fill('tomar')
    await expect(direction).toHaveAttribute('data-target', 'en')
  })
})

test('cards truncate, expand, copy and delete', async ({ page }) => {
  const items = cards(page)
  const other = items.first().locator('.other')
  const clipped = () => other.evaluate((e) => e.scrollWidth > e.clientWidth)

  await expect(other).toHaveText(LONG_EN)
  expect(await clipped()).toBe(true)
  await items.first().locator('.card-text').click()
  expect(await clipped()).toBe(false)

  await page.getByRole('button', { name: 'English to Portuguese' }).click()
  // Swapping the languages leaves the cards alone.
  await expect(page.getByRole('button', { name: 'Portuguese to English' })).toBeVisible()
  await expect(other).toHaveText(LONG_EN)

  // Opening another card closes the first.
  await items.last().locator('.card-text').click()
  await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(1)
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (text) => void (document.title = text)
  })
  await page.getByRole('button', { name: 'Copy' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.title()).toBe('Bom dia')

  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(items).toHaveCount(1)
  await page.reload()
  await expect(items).toHaveCount(1)
})

test('searches translations in both languages', async ({ page }) => {
  const items = cards(page)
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

  await expect.poll(() => bottom('.controls')).toBe(852 - 34 - 12)
  await textBox(page).click()
  const translate = '.editor .primary'
  await expect.poll(() => bottom(translate)).toBe(852 - 34 - 12)
  await setViewport('resize', 472, 0)
  expect(await bottom(translate)).toBe(472 - 12)
  // The pan can come after the resize.
  await setViewport('scroll', 472, 200)
  expect(await bottom(translate)).toBe(200 + 472 - 12)
  // A stale offset must not move the app once the keyboard is closed.
  await setViewport('resize', 852, 24)
  expect(await bottom(translate)).toBe(852 - 34 - 12)
})

test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 852 } })

  test('searching hides the composer until the keyboard closes', async ({ page }) => {
    const composer = textBox(page)
    const search = page.getByRole('searchbox')
    await composer.tap()
    await input(page).fill('Hello')
    await page.getByRole('button', { name: 'Close' }).tap()
    await search.tap()
    await expect(composer).toBeHidden()
    await search.fill('dia')
    await search.press('Enter')
    await expect(composer).toBeVisible()
    await expect(composer).toContainText('Hello')
    await expect(search).toHaveValue('dia')
  })
})
