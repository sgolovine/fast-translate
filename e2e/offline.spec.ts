import { expect, test, type Page } from '@playwright/test'

// Phrases the models get right today, to catch regressions such as losing the
// Brazilian tag (which gives "casa de banho", "telemóvel" and "frigorífico").
const EN_PT = [
  ['Where is the bathroom?', 'Onde fica o banheiro?'],
  ['I put my cell phone in the fridge.', 'Coloquei meu celular na geladeira.'],
  ['Can you give me a hand?', 'Pode me ajudar?'],
  ["What's up, man?\nWhere is the bathroom?", 'E aí, cara?\nOnde fica o banheiro?'],
]
const PT_EN = [
  ['Tô morrendo de fome.', "I'm starving."],
  ['A gente se vê amanhã.', "I'll see you tomorrow."],
]

const cards = (page: Page) => page.getByRole('list', { name: 'Translations' }).getByRole('listitem')

async function check(page: Page, phrases: string[][]) {
  for (const [input, expected] of phrases) {
    const count = await cards(page).count()
    await page.getByRole('button', { name: /^Text to translate/ }).click()
    const editor = page.getByRole('dialog', { name: 'Translate text' })
    await editor.getByLabel('Text to translate').fill(input)
    const start = Date.now()
    await editor.getByRole('button', { name: 'Translate', exact: true }).click()
    await expect(cards(page)).toHaveCount(count + 1)
    await expect.soft(cards(page).first().locator('.selected')).toHaveText(expected)
    await expect.soft(cards(page).first().locator('.other')).toHaveText(input)
    await expect(editor).toBeHidden()
    await expect(page.getByRole('button', { name: /^Text to translate/ })).toContainText('Type in')
    console.log(`${JSON.stringify(input)}: ${Date.now() - start} ms`)
  }
}

test('downloads once, then translates both ways offline', async ({ page, context }) => {
  await page.goto('/')
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true)

  // The download keeps going while moving between pages.
  await page.getByRole('button', { name: /^Download/ }).click()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByText('Downloading model…')).toBeVisible()
  // Stop waiting as soon as either outcome appears.
  await expect(page.getByText('ready offline').or(page.getByRole('alert'))).toBeVisible({
    timeout: 4 * 60_000,
  })
  await expect(page.getByRole('alert')).toHaveCount(0)

  await context.setOffline(true)
  await page.close()
  page = await context.newPage()
  await page.goto('/')

  await check(page, EN_PT)
  await page.getByRole('button', { name: 'English to Portuguese' }).click()
  await expect(cards(page).last().locator('.selected')).toHaveText(EN_PT[0][0])
  await check(page, PT_EN)
  await expect(page.getByRole('alert')).toHaveCount(0)

  // History and the chosen language survive a restart.
  await page.reload()
  await expect(cards(page)).toHaveCount(EN_PT.length + PT_EN.length)
  await expect(page.getByRole('button', { name: 'Portuguese to English' })).toBeVisible()

  await page.goto('/settings')
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Clear model' }).click()
  await expect(page.getByRole('button', { name: /^Download/ })).toBeVisible()
  expect(await page.evaluate(() => caches.has('transformers-cache'))).toBe(false)
})
