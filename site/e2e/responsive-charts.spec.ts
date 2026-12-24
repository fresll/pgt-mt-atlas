import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { ANY_PLOT, labelProblems } from './sketch'

const pages = ['heteroplasmy-landscape', 'embryo-concordance', 'embryo-to-offspring', 'pgt-mt-pgt-a-model']
for (const lang of ['ru', 'en', 'es', 'zh-Hans']) {
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    test(`${lang}: charts fit the page at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      test.skip(!existsSync(`dist/${lang}/index.html`), `${lang} is not enabled in this build`)
      await page.setViewportSize(viewport)
      for (const slug of pages) {
        await page.goto(`${lang}/science/${slug}/`)
        await expect(page.locator(ANY_PLOT).first()).toBeVisible()
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
        // разделы 01–03 помещаются целиком, без прокрутки вбок; подписи не сталкиваются
        if (slug !== 'pgt-mt-pgt-a-model') {
          await expect(page.locator('.chart-viewport')).toHaveCount(0)
          await expect.poll(() => labelProblems(page), `${lang} ${slug} labels`).toEqual([])
        }
      }
    })
  }
}
