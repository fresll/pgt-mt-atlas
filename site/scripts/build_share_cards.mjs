// Карточки для превью ссылок (og:image): public/share/{язык}.png, 1200×630.
// Рисуются из самих страниц — заголовок, подзаголовок и поле эмбрионов главной, — поэтому не расходятся с сайтом.
// Запуск после изменения набора данных или названия:  node scripts/build_share_cards.mjs
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

Object.assign(process.env, { VITE_ATLAS_PRIVATE_PREVIEW: '0', VITE_ATLAS_ENGLISH_PUBLIC: '1', VITE_ATLAS_CHINESE_PUBLIC: '1', VITE_ATLAS_ARABIC_PUBLIC: '1' })
const root = fileURLToPath(new URL('..', import.meta.url))
const out = fileURLToPath(new URL('../public/share/', import.meta.url))
mkdirSync(out, { recursive: true })

const server = await createServer({ root, server: { port: 5187, strictPort: true }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch()
try {
  await Promise.all(['ru', 'en', 'es', 'zh-Hans', 'ar'].map(async (lang) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light' })
    await page.goto(`http://localhost:5187${server.config.base}${lang}/`)
    await page.waitForSelector('.sk-field .sk-plot')
    await page.evaluate(async () => {
      const pick = (q) => document.querySelector(q).cloneNode(true)
      const h1 = pick('.sk-hero h1')
      h1.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
      const card = document.createElement('div')
      card.id = 'share-card'
      card.append(h1, pick('.sk-hero .sk-title-rule'), pick('.sk-hero .sk-subtitle'), pick('.sk-field .sk-plot'))
      const style = document.createElement('style')
      style.textContent = `
        body > *:not(#share-card):not(#root) { display: none } #root { height: 0; overflow: hidden }
        #share-card { position: fixed; inset: 0 0 auto 0; z-index: 99; width: 1200px; height: 630px; overflow: hidden; box-sizing: border-box; padding: 34px 54px 0; display: flex; flex-direction: column; background: #fff; color: var(--sk-ink-2) }
        #share-card h1 { font: 600 82px/1 var(--font-display); color: var(--sk-ink); margin: 0 }
        #share-card h1 em { font-weight: 500 }
        #share-card .sk-title-rule { display: block; width: 430px; height: 14px; margin: 6px 0 12px }
        #share-card .sk-subtitle { font: 400 24px/1.35 var(--font-text); max-width: 1092px; margin: 0 0 20px }
        #share-card .sk-plot { width: 1092px; flex: 1 1 0; min-height: 0; margin-bottom: 16px }`
      document.head.append(style)
      document.body.append(card)
      await document.fonts.ready
    })
    await page.screenshot({ path: `${out}${lang}.png`, clip: { x: 0, y: 0, width: 1200, height: 630 } })
    await page.close()
  }))
} finally {
  await browser.close()
  await server.close()
}
