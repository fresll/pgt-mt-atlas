import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures'
import { labelProblems, markCentre } from './sketch'

interface Obs { id: string; variant: string; q: string; value: number | null; low: number | null; high: number | null; stage: string }
interface Part { embryo: string; fraction: string; value: number; cls: string }
const atlas = JSON.parse(readFileSync(new URL('../src/data/atlas.json', import.meta.url), 'utf8')) as {
  fig3: Obs[]
  fig4: Part[]
}
const LANDSCAPE = 'ru/science/heteroplasmy-landscape/'

test('landscape draws every embryo once, on the axis at its published value and ND results off the axis', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(LANDSCAPE)
  const drawn = await page.locator('.field-frame .sk-plot').evaluate((svg) => {
    const tick = (label: string) => [...svg.querySelectorAll('.axis g')].find((g) => g.querySelector('text')?.textContent === label)!.querySelector('line')!.getBoundingClientRect().left
    const zero = tick('0')
    const quarter = tick('25')
    return [...svg.querySelectorAll<SVGGElement>('.embryo')].map((g) => {
      const x = g.getBoundingClientRect()
      const paper = g.querySelector('.sg-paper')!.getBoundingClientRect()
      return { id: g.dataset.id!, pct: ((paper.left + paper.width / 2 - zero) / (quarter - zero)) * 25, nd: !!g.querySelector('.sg.nd'), w: x.width }
    })
  })
  expect(drawn).toHaveLength(187)
  expect(new Set(drawn.map((d) => d.id))).toEqual(new Set(atlas.fig3.map((o) => o.id)))
  for (const o of atlas.fig3) {
    const d = drawn.find((x) => x.id === o.id)!
    expect(d.nd, o.id).toBe(o.q === 'not_detected')
    if (d.nd) expect(d.pct, o.id).toBeLessThan(-2)
    else expect(Math.abs(d.pct - (o.q === 'interval' ? o.high! : o.value!)), o.id).toBeLessThan(0.2)
  }
})

test('any embryo opens its record; keyboard, views and filters keep the selection consistent', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(LANDSCAPE)
  await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
  const exact = atlas.fig3.find((o) => o.q === 'exact' && o.value === 40.3)!
  const point = await markCentre(page, exact.id)
  await page.mouse.move(point.x, point.y)
  await expect(page.locator('.sketch-tip')).toContainText('40,3%')
  await page.mouse.click(point.x, point.y)
  await expect(page.locator('.detail')).toContainText(exact.id)
  await expect(page.locator('.detail .passport-value')).toHaveText('40,3%')
  await expect(page.locator('.embryo.is-selected')).toHaveAttribute('data-id', exact.id)
  await expect(page.locator('.detail .passport a[href*="science/data/?id="]')).toHaveAttribute('href', new RegExp(exact.id))
  // стрелки: соседняя запись, End — наибольшее значение, Escape снимает выбор
  const plot = page.locator('.field-frame .sk-plot')
  await plot.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.embryo.is-selected')).not.toHaveAttribute('data-id', exact.id)
  await page.keyboard.press('End')
  await expect(page.locator('.detail .passport-value')).toHaveText('100%')
  // расположение меняется, набор и выбор — нет
  for (const view of ['По публикациям', 'Все вместе', 'По вариантам мтДНК']) {
    await page.getByRole('button', { name: view, exact: true }).click()
    await expect(page.locator('.embryo')).toHaveCount(187)
    await expect(page.locator('.embryo.is-selected')).toHaveCount(1)
  }
  await plot.focus()
  await page.keyboard.press('Escape')
  await expect(page.locator('.detail')).toHaveCount(0)
  // фильтр стадии убирает знаки, таблицу и выбранную запись вместе
  const cleavage = atlas.fig3.filter((o) => o.stage === 'cleavage')
  const first = await markCentre(page, cleavage[0].id)
  await page.mouse.click(first.x, first.y)
  await expect(page.locator('.detail')).toBeVisible()
  await page.getByRole('button', { name: 'Исследовать' }).click()
  await page.getByLabel('Стадия дробления').uncheck()
  await expect(page.locator('.embryo')).toHaveCount(187 - cleavage.length)
  await expect(page.locator('.detail')).toHaveCount(0)
  await expect(page.locator('details.table-details tbody tr')).toHaveCount(187 - cleavage.length)
})

test('concordance rows show the published value of every part and the range of each embryo', async ({ page }) => {
  await page.goto('ru/science/embryo-concordance/')
  const read = () => page.locator('.parts-row').evaluateAll((rows) => rows.map((r) => ({
    id: (r as SVGGElement).dataset.id!, range: Number((r as SVGGElement).dataset.range), wide: r.classList.contains('wide'),
    parts: Object.fromEntries([...r.querySelectorAll<SVGGElement>('[data-part]')].map((g) => [g.dataset.part!, Number(g.dataset.value)])),
  })))
  const expected = new Map<string, Record<string, number>>()
  for (const f of atlas.fig4) expected.set(f.embryo, { ...expected.get(f.embryo), [f.fraction]: f.value })
  const level = await read()
  expect(level).toHaveLength(40)
  for (const row of level) {
    const parts = expected.get(row.id)!
    expect(row.parts, row.id).toEqual(parts)
    const range = Math.max(...Object.values(parts)) - Math.min(...Object.values(parts))
    expect(row.range, row.id).toBeCloseTo(range, 6)
    expect(row.wide, row.id).toBe(range > 5)
  }
  await page.getByRole('button', { name: 'Отличие от биоптата ТЭ, п. п.' }).click()
  for (const row of await read()) for (const [part, v] of Object.entries(row.parts))
    expect(v, `${row.id} ${part}`).toBeCloseTo(expected.get(row.id)![part] - expected.get(row.id)!.te_biopsy, 6)
  await expect(page.locator('.ranges [data-row]')).toHaveCount(3)
  await expect(page.locator('.ranges [data-row="cleavage"] .dot')).toHaveCount(19)
  await expect(page.locator('.ranges [data-row="pathogenic"]')).toHaveAttribute('data-median', '2.2')
  await page.getByLabel('Показывать HV2').uncheck()
  await expect(page.locator('.parts-row')).toHaveCount(21)
  await expect(page.locator('.ranges [data-row]')).toHaveCount(2)
})

test('labels never collide or leave the drawing at any width', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    for (const slug of ['heteroplasmy-landscape', 'embryo-concordance', 'embryo-to-offspring']) {
      await page.goto(`ru/science/${slug}/`)
      await expect(page.locator('.sk-plot').first()).toBeVisible()
      await expect.poll(() => labelProblems(page), `${slug} ${width}`).toEqual([])
      if (slug === 'heteroplasmy-landscape') {
        await page.getByRole('button', { name: 'По публикациям', exact: true }).click()
        await expect.poll(() => labelProblems(page), `${slug} ${width}, публикации`).toEqual([])
      }
    }
  }
})

test('a chart is saved as a readable PNG', async ({ page }) => {
  await page.goto(LANDSCAPE)
  await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Скачать рисунок (PNG)' }).click()])
  expect(download.suggestedFilename()).toBe('pgt-mt-atlas_heteroplasmy-landscape.png')
  const chunks: Buffer[] = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer)
  const png = Buffer.concat(chunks)
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  expect(png.readUInt32BE(16)).toBeGreaterThan(2000)
  expect(png.length).toBeGreaterThan(80_000)
  await expect(page.locator('.sketch-actions [role=alert]')).toHaveCount(0)
})

test('home page: the drawing follows the text and the field leads to the record', async ({ page }) => {
  await page.goto('ru/')
  const stage = page.locator('.sk-dive-stage')
  await expect(stage.locator('svg')).toBeAttached()
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-step]').nth(i).evaluate((el) => { const r = el.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2) })
    await expect(stage).toHaveAttribute('data-shot', String(i))
  }
  await expect(page.locator('.sk-field .embryo')).toHaveCount(187)
  const id = atlas.fig3.find((o) => o.q === 'interval')!.id
  const point = await markCentre(page, id, '.sk-field .sk-plot')
  await page.mouse.click(point.x, point.y)
  await page.locator('.sk-field-pick').getByRole('link', { name: 'Открыть запись' }).click()
  await expect(page).toHaveURL(new RegExp(`/ru/science/data/\\?id=${id}$`))
  await expect(page.locator('.detail')).toContainText('26–45')
})

test('record table shows whole rows and says when it is wider than the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('ru/science/data/')
  const wrap = page.locator('.table-wrap').first()
  await wrap.scrollIntoViewIfNeeded()
  const visible = await wrap.evaluate((el) => { const b = el.getBoundingClientRect(); return [...el.querySelectorAll('tbody tr')].filter((r) => r.getBoundingClientRect().bottom <= b.bottom).length })
  expect(visible).toBeGreaterThanOrEqual(8)
  await expect(page.locator('.scroll-hint')).toBeVisible()
  await expect(page.locator('.table-shell')).toHaveClass(/has-more/)
  await wrap.evaluate((el) => { el.scrollLeft = el.scrollWidth })
  await expect(page.locator('.table-shell')).not.toHaveClass(/has-more/)
})
