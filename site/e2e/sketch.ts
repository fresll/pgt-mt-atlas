import type { Page } from '@playwright/test'

/** Рисованные графики (разделы 01–03, главная) и графики Plotly (модель) */
export const ANY_PLOT = ':is(.sk-plot, .js-plotly-plot)'

/** Подписи рисованных графиков, которые наезжают друг на друга или выходят за край рисунка. */
export async function labelProblems(page: Page): Promise<string[]> {
  return page.locator('.chart-frame .sk-plot').evaluateAll((plots) => plots.flatMap((plot, n) => {
    const frame = plot.getBoundingClientRect()
    const labels = [...plot.querySelectorAll('text')].filter((t) => t.textContent?.trim()).map((t) => ({ text: t.textContent!, box: t.getBoundingClientRect() }))
    const out = labels.filter(({ box }) => box.left < frame.left - 1.5 || box.right > frame.right + 1.5 || box.bottom > frame.bottom + 1.5)
      .map(({ text, box }) => `#${n} за краем: «${text}» ${Math.round(box.left - frame.left)}…${Math.round(box.right - frame.right)}`)
    labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => {
      const w = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left)
      const h = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top)
      // строки одной подписи стоят плотно: рамка шрифта выше самих букв
      if (w > 1 && h > 5) out.push(`#${n} наложение: «${a.text}» и «${b.text}»`)
    }))
    return out
  }))
}

/** Координаты знака на экране (центр) */
export async function markCentre(page: Page, id: string, plot = '.chart-frame .sk-plot') {
  const mark = page.locator(`${plot} [data-id="${id}"]`).first()
  await mark.scrollIntoViewIfNeeded()
  const box = (await mark.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
