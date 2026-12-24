// Сохранение рисованного графика в PNG: стили и шрифты страницы переносятся в копию SVG,
// снизу добавляются название и адрес страницы, чтобы рисунок не терял источник.
const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'paint-order', 'display', 'transform', 'transform-origin', 'font-variant-numeric'] as const

async function dataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Файл шрифта нужен, если его unicode-range содержит хотя бы один символ рисунка. */
export function covers(range: string, text: string): boolean {
  if (!range) return true
  const spans = range.split(',').map((part) => {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-')
    return a.includes('?') ? [parseInt(a.replace(/\?/g, '0'), 16), parseInt(a.replace(/\?/g, 'F'), 16)] : [parseInt(a, 16), parseInt(b ?? a, 16)]
  })
  return [...text].some((ch) => { const c = ch.codePointAt(0)!; return c > 32 && spans.some(([a, b]) => c >= a && c <= b) })
}

async function fontCss(families: Set<string>, text: string): Promise<string> {
  const jobs: Promise<string>[] = []
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList
    try { rules = sheet.cssRules } catch { continue } // чужая таблица стилей недоступна для чтения
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const get = (name: string) => rule.style.getPropertyValue(name)
      const family = get('font-family').replace(/["']/g, '')
      const url = /url\(["']?([^"')]+)["']?\)/.exec(get('src'))?.[1]
      if (!url || !families.has(family) || !covers(get('unicode-range'), text)) continue
      const base = sheet.href ?? document.baseURI
      jobs.push(dataUrl(new URL(url, base).href).then((data) =>
        `@font-face{font-family:'${family}';font-weight:${get('font-weight') || 'normal'};font-style:${get('font-style') || 'normal'};unicode-range:${get('unicode-range') || 'U+0-10FFFF'};src:url(${data})}`))
    }
  }
  return (await Promise.all(jobs)).join('')
}

export async function savePicture(svg: SVGSVGElement, fileName: string, title: string, scale = 3): Promise<void> {
  const { width: w, height: h } = svg.viewBox.baseVal
  const margin = 24
  const foot = 44
  const copy = svg.cloneNode(true) as SVGSVGElement
  const from = [...svg.querySelectorAll('*')]
  const to = [...copy.querySelectorAll<SVGElement>('*')]
  const families = new Set<string>()
  from.forEach((el, i) => {
    const cs = getComputedStyle(el)
    to[i].setAttribute('style', PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'))
    if (el.tagName === 'text' || el.tagName === 'tspan') for (const f of cs.fontFamily.split(',')) families.add(f.trim().replace(/["']/g, ''))
  })
  const root = getComputedStyle(document.documentElement)
  const token = (name: string) => root.getPropertyValue(name).trim()
  const NS = 'http://www.w3.org/2000/svg'
  const page = document.createElementNS(NS, 'svg')
  page.setAttribute('xmlns', NS)
  const W = w + margin * 2
  const H = h + margin + foot
  page.setAttribute('viewBox', `0 0 ${W} ${H}`)
  page.setAttribute('width', String(W * scale))
  page.setAttribute('height', String(H * scale))
  const add = (tag: string, attrs: Record<string, string | number>, text?: string) => {
    const el = document.createElementNS(NS, tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
    if (text) el.textContent = text
    page.append(el)
    return el
  }
  const source = `${location.host}${location.pathname}`
  const style = add('style', {})
  const rings = document.getElementById('sign-rings')
  if (rings) page.append(rings.cloneNode(true))
  add('rect', { width: W, height: H, fill: token('--sk-paper') || '#fff' })
  copy.setAttribute('x', String(margin))
  copy.setAttribute('y', String(margin / 2))
  copy.setAttribute('width', String(w))
  copy.setAttribute('height', String(h))
  for (const name of ['class', 'style', 'tabindex', 'role', 'aria-label']) copy.removeAttribute(name)
  page.append(copy)
  families.add('IBM Plex Sans')
  add('text', { x: margin, y: H - 18, fill: token('--sk-muted') || '#5f6787', 'font-family': "'IBM Plex Sans', sans-serif", 'font-size': 13 }, `${title} · ${source}`)
  style.textContent = await fontCss(families, page.textContent ?? '')
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(page)], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('SVG image'))
      img.src = url
    })
    // Safari декодирует вложенные шрифты после события load
    await img.decode?.().catch(() => undefined)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(W * scale)
    canvas.height = Math.round(H * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG'))), 'image/png'))
    const link = URL.createObjectURL(png)
    const a = document.createElement('a')
    a.href = link
    a.download = `${fileName}.png`
    a.click()
    setTimeout(() => URL.revokeObjectURL(link), 1000)
  } finally {
    URL.revokeObjectURL(url)
  }
}
