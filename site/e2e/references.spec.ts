import { test, expect } from './fixtures'

test('bibliography opens the citing paragraph and retains the reading level through switches and reload', async ({ page }) => {
  await page.goto('ru/fundamentals/references/#ref-bernardinogomes2025')
  await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
  const link = page.locator('#ref-bernardinogomes2025 .fd-ref-used a[href*="heteroplasmy-and-threshold-effects"]')
  const cite = '#cite-bernardinogomes2025-1'
  await expect(link).toHaveAttribute('href', /\?level=advanced#cite-bernardinogomes2025-1$/)
  await link.click()
  for (const action of ['open', 'switch', 'reload']) {
    if (action === 'switch') await page.locator('.language-switch [hreflang="es"]').click()
    if (action === 'reload') await page.reload()
    await expect(page.locator('.fd-levels')).toHaveAttribute('data-level', 'advanced')
    await expect(page.locator(cite)).toBeInViewport()
    await expect(page.locator(cite)).toBeFocused()
    await expect(page.locator('.fd-essentials')).toBeHidden()
  }
})

test('Back returns to the clicked occurrence even if a paper is cited more than once', async ({ page }) => {
  await page.goto('ru/fundamentals/heteroplasmy-and-threshold-effects/?level=advanced')
  await expect(page.locator('.fd-levels')).toHaveAttribute('data-level', 'advanced')
  const link = page.locator('.fd-advanced a[href="#ref-okazaki2026"]').last()
  const id = await link.getAttribute('id')
  expect(id).toMatch(/^cite-okazaki2026-\d+$/)
  await link.click()
  await expect(page.locator('details.fd-refs')).toHaveAttribute('open', '')
  await expect(page.locator('#ref-okazaki2026')).toBeInViewport()
  await page.goBack()
  await expect(page.locator('#' + id)).toBeInViewport()
  await expect(page.locator('#' + id)).toBeFocused()
  await page.goForward()
  await expect(page.locator('#ref-okazaki2026')).toBeInViewport()
})

test('the curator bibliography has the complete byline for Iliushchenko et al.', async ({ page }) => {
  await page.goto('ru/ilya-mazunin/')
  const authors = page.locator('.pub-list li').filter({ has: page.locator('a[href$="molbev/msae261"]') }).locator('.pub-authors')
  await expect(authors).toContainText('Mazunin I., Voronka A., Knorre D., Kunz W.S., Kapranov P.')
  await expect(authors).toContainText('Fellay J., Khrapko K.')
  expect((await authors.innerText()).split(', ')).toHaveLength(16)
})
