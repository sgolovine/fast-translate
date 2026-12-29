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

async function check(page: Page, phrases: string[][]) {
  for (const [input, expected] of phrases) {
    await page.getByLabel('Text to translate').fill(input)
    const start = Date.now()
    await page.getByRole('button', { name: 'Translate', exact: true }).click()
    await expect.soft(page.locator('output')).toHaveText(expected)
    console.log(`${JSON.stringify(input)}: ${Date.now() - start} ms`)
  }
}

test('downloads once, then translates both ways offline', async ({ page, context }) => {
  await page.goto('/')
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true)

  await page.getByRole('button', { name: /Download models/ }).click()
  // Stop waiting as soon as either outcome appears.
  await expect(page.getByText('Ready offline').or(page.getByRole('alert'))).toBeVisible({
    timeout: 4 * 60_000,
  })
  await expect(page.getByRole('alert')).toHaveCount(0)

  await context.setOffline(true)
  await page.close()
  page = await context.newPage()
  await page.goto('/')
  await expect(page.getByText('Ready offline')).toBeVisible()

  await check(page, EN_PT)
  await page.getByRole('button', { name: /English → Português/ }).click()
  await check(page, PT_EN)
  await expect(page.getByRole('alert')).toHaveCount(0)

  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete models' }).click()
  await expect(page.getByRole('button', { name: /Download models/ })).toBeVisible()
  expect(await page.evaluate(() => caches.has('transformers-cache'))).toBe(false)
})
