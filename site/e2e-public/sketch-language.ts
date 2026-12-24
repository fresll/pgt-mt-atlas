import { expect, type Page } from '@playwright/test'
import { labelProblems } from '../e2e/sketch'

export const SKETCHES = [['heteroplasmy-landscape', 1], ['embryo-concordance', 2], ['embryo-to-offspring', 1]] as const

/** Все слова рисованных графиков страницы: подписи, описания для экранного диктора, кнопки, легенды */
export const sketchWords = (page: Page) => page.locator('.sketch-frame').evaluateAll((frames) => frames.flatMap((frame) => [
  frame.getAttribute('aria-label') ?? '',
  ...[...frame.querySelectorAll('[aria-label],[title]')].flatMap((n) => [n.getAttribute('aria-label') ?? '', n.getAttribute('title') ?? '']),
  ...[...frame.querySelectorAll('text, .sketch-tip, .sketch-actions')].map((n) => n.textContent ?? ''),
]).filter(Boolean))

/** Подсказки каждой записи: их показывает и наведение, и перебор стрелками. */
export async function allTips(page: Page): Promise<string[]> {
  const out: string[] = []
  for (const plot of await page.locator('.sketch-frame .sk-plot').all()) {
    await plot.focus()
    await page.keyboard.press('Home')
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) {
      const tip = await page.locator('.sketch-tip').innerText()
      const at = `${await plot.evaluate((el) => el.querySelector('.is-selected')?.getAttribute('data-id') ?? '')}|${tip}`
      if (seen.has(at)) break
      seen.add(at)
      out.push(tip)
      await page.keyboard.press('ArrowRight')
    }
    await page.keyboard.press('Escape')
  }
  return out
}

/** Подписи и подсказки на нужном языке, без наложений и прокрутки вбок — на широком экране, при масштабе 200% и на телефоне. */
export async function checkSketches(page: Page, lang: string, clean: (words: string[]) => void, shot: (name: string) => string) {
  for (const [slug, count] of SKETCHES) {
    for (const [name, width, height] of [['wide', 1600, 1100], ['200', 800, 550], ['phone', 390, 844]] as const) {
      await page.setViewportSize({ width, height })
      await page.goto(`${lang}/science/${slug}/`)
      await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
      await expect(page.locator('.sketch-frame .sk-plot')).toHaveCount(count)
      await page.evaluate(() => document.fonts.ready)
      await expect.poll(() => labelProblems(page), `${lang} ${slug} ${name}`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      clean(await sketchWords(page))
      for (let i = 0; i < count; i++) await page.locator('.sketch-frame').nth(i).screenshot({ path: shot(`${slug}-${i + 1}-${name}.png`), animations: 'disabled' })
      if (name === 'wide') {
        const tips = await allTips(page)
        expect(tips.length, slug).toBeGreaterThanOrEqual(count)
        expect(tips.every((tip) => tip.trim().length > 3)).toBe(true)
        clean(tips)
        if (slug === 'heteroplasmy-landscape') for (const i of [1, 2]) {
          await page.locator('.seg').first().locator('button').nth(i).click()
          await expect.poll(() => labelProblems(page), `${lang} ${slug} ${name} view ${i}`).toEqual([])
          clean(await sketchWords(page))
        }
      }
    }
  }
}
