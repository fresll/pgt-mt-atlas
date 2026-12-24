import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures'

const atlas = JSON.parse(readFileSync(new URL('../src/data/atlas.json', import.meta.url), 'utf8')) as {
  fig5: { id: string; q: string; emb_q: string; in_figure: boolean }[]
  stats: { fig5: { n_both_nd_pairs: number; n_both_nd_children: number } }
}

test('ND-to-ND pairs are counted but never plotted as exact delta zero', async ({ page }) => {
  const bothND = atlas.fig5.filter(p => p.in_figure && p.q === 'not_detected' && p.emb_q === 'not_detected')
  expect(bothND).toHaveLength(16)
  expect(atlas.stats.fig5.n_both_nd_children).toBe(12)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('ru/science/embryo-to-offspring/')
  const chart = page.locator('.pairs-frame .sk-plot')
  await expect(chart).toBeVisible()
  await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
  // у пар «н/в → н/в» один общий пучок без числа Δ; остальные 14 сопоставлений подписаны по отдельности
  const ids = await chart.locator('.pair[data-id]').evaluateAll(marks => marks.map(m => (m as SVGGElement).dataset.id!))
  expect(ids).toHaveLength(14)
  expect(ids.some(id => bothND.some(p => p.id === id))).toBe(false)
  const bundle = chart.locator('.pair.both')
  expect((await bundle.getAttribute('data-ids'))!.split(' ').sort()).toEqual(bothND.map(p => p.id).sort())
  await expect(bundle.locator('.delta')).toHaveCount(0)
  await expect(bundle).toContainText('16 из 30')
  await bundle.locator('text').first().scrollIntoViewIfNeeded()
  const box = (await bundle.locator('text').first().boundingBox())!
  await page.mouse.click(box.x + 20, box.y + box.height / 2)
  await expect(page.getByTestId('shared-pairs').getByRole('button')).toHaveCount(16)
  await expect(page.locator('article')).toContainText('У 12 плодов и детей оба результата «не выявлено» (16 сопоставлений)')
  await page.locator('.table-details summary').click()
  const row = page.locator('table.data tbody tr', { hasText: 'C15' })
  await expect(row).toContainText('н/в → н/в')
  await expect(row).toContainText('Табл. 1')
})

test('single-ND comparisons start at the true embryo percentage, end on the ND shelf and stay selectable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('ru/science/embryo-to-offspring/')
  await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
  const chart = page.locator('.pairs-frame .sk-plot')
  await chart.scrollIntoViewIfNeeded()
  await expect(chart.locator('.embryo-end[data-child="C14"] .value')).toHaveText('1,8')
  const seen = new Set<number>()
  for (const id of ['C14b', 'C14c', 'C14d']) {
    const pair = chart.locator(`.pair[data-id="${id}"]`)
    await expect(pair.locator('.delta')).toHaveText('≥ −1,8')
    await pair.locator('.code').scrollIntoViewIfNeeded()
    const shelf = (await chart.locator('.nd-zone').first().boundingBox())!
    const end = (await pair.locator('.end').boundingBox())!
    expect(end.y).toBeGreaterThan(shelf.y)
    seen.add(Math.round(end.y - shelf.y))
    const code = (await pair.locator('.code').boundingBox())!
    await page.mouse.click(code.x + code.width / 2, code.y + code.height / 2)
    await expect(page.locator('.detail')).toContainText(id)
    await expect(page.locator('.detail')).toContainText('≥ −1,8')
  }
  expect(seen.size).toBe(3)
})

test('children whose results differ are the only ones marked, and C5d appears as an upper bound on request', async ({ page }) => {
  await page.goto('ru/science/embryo-to-offspring/')
  await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
  const chart = page.locator('.pairs-frame .sk-plot')
  const marked = await chart.locator('.pair.marked[data-id]').evaluateAll(m => m.map(e => (e as SVGGElement).dataset.id!).sort())
  expect(marked).toEqual(['C5a', 'C5b', 'C5c', 'C5e', 'C5f', 'C5g', 'C5h'])
  await expect(chart.locator('.pair[data-id="C5d"]')).toHaveCount(0)
  await page.getByRole('checkbox').check()
  await expect(chart.locator('.pair[data-id="C5d"].bound')).toContainText('<10%')
})
