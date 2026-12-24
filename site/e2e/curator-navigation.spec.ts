import { expect, test } from './fixtures'

const slugs = ['mtdna-and-maternal-inheritance', 'heteroplasmy-and-threshold-effects', 'mitochondrial-genetic-bottleneck', 'embryo-development-and-biopsy', 'how-pgt-mt-works', 'interpretation-and-limitations']

test('all six sidebar chapter links reset Advanced and scroll to the top', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.addInitScript(() => localStorage.setItem('atlas-fundamentals-level', 'advanced'))
  await page.goto(`ru/fundamentals/${slugs[4]}/`)
  for (const slug of slugs) {
    await expect(page.locator('.fd-advanced')).toBeHidden()
    await page.getByRole('button', { name: 'Углублённо', exact: true }).click()
    await expect(page.locator('.fd-advanced')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.locator(`.fd-toc a[href$="/${slug}/"]`).click()
    await expect(page).toHaveURL(new RegExp(`/${slug}/$`))
    await expect(page.locator('.fd-advanced')).toBeHidden()
    await expect(page.locator('.fd-essentials')).toBeVisible()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  }
})

test('new pages open at the top while figure and source anchors stay usable', async ({ page }) => {
  await page.goto(`ru/fundamentals/${slugs[5]}/`)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.locator('footer.site').getByRole('link', { name: 'О проекте', exact: true }).click()
  await expect(page.locator('h1')).toHaveText('О проекте')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.goto('ru/fundamentals/')
  await page.locator('a[href$="#model-bottleneck"]').click()
  await expect(page).toHaveURL(/#model-bottleneck$/)
  await expect.poll(() => page.locator('#model-bottleneck').evaluate(el => {
    const r = el.getBoundingClientRect()
    return r.top >= 0 && r.top < innerHeight
  })).toBe(true)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
})

test('virtual oocyte count choices stay together at every viewport width', async ({ page }) => {
  await page.goto('ru/fundamentals/mitochondrial-genetic-bottleneck/')
  const group = page.locator('.fd-count-options')
  for (const width of [390, 600, 850, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    const tops = await group.locator('button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top))
    expect(Math.max(...tops) - Math.min(...tops), `width ${width}`).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  }
})

test('landscape marks 18% and 30% as published reference lines, without safe or unsafe colouring', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('ru/science/heteroplasmy-landscape/')
  const plot = page.locator('.field-frame .sk-plot')
  await expect(plot.locator('.guide')).toHaveCount(2)
  await expect(plot.locator('.guide').nth(0)).toContainText('18%')
  await expect(plot.locator('.guide').nth(1)).toContainText('30%')
  // единственная подложка — зона «не выявлено», она вне числовой оси
  await expect(plot.locator('.axis rect')).toHaveCount(1)
  await expect(plot.locator('.axis rect.nd-zone')).toHaveCount(1)
})

test('model charts keep fixed scientific axes and offer no zoom reset that would do nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('ru/science/pgt-mt-pgt-a-model/')
  const plots = page.locator('.chart-frame .js-plotly-plot')
  await expect(plots).toHaveCount(3)
  await expect(plots.first().locator('.main-svg').first()).toBeVisible()
  for (const plot of await plots.all()) expect(await plot.evaluate((el: any) => [el._fullLayout.xaxis.fixedrange, el._fullLayout.yaxis.fixedrange])).toEqual([true, true])
  await expect(page.getByRole('button', { name: 'Сбросить масштаб' })).toHaveCount(0)
})
