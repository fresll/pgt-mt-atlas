/** Раздвигает подписи по вертикали: порядок сохраняется, шаг не меньше gap, всё остаётся между min и max. */
export function spreadLabels(ys: number[], gap: number, min = -Infinity, max = Infinity): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i)
  // блоки соседних подписей: слипшиеся объединяются и центрируются вокруг своих точек
  const blocks: { sum: number; items: number[]; top: number }[] = []
  for (const { y, i } of order) {
    let block = { sum: y, items: [i], top: y }
    for (;;) {
      const height = (block.items.length - 1) * gap
      block.top = Math.min(Math.max(block.sum / block.items.length - height / 2, min), max - height)
      const prev = blocks[blocks.length - 1]
      if (!prev || prev.top + prev.items.length * gap <= block.top + 1e-9) break
      blocks.pop()
      block = { sum: prev.sum + block.sum, items: [...prev.items, ...block.items], top: 0 }
    }
    blocks.push(block)
  }
  const out = new Array<number>(ys.length)
  for (const b of blocks) b.items.forEach((i, k) => (out[i] = b.top + k * gap))
  return out
}

/** Плотная укладка точек вдоль оси: одинаковые и близкие значения расходятся вверх и вниз. */
export function packDots(xs: number[], step: number): number[] {
  const placed: [number, number][] = []
  const out = new Array<number>(xs.length)
  for (const i of xs.map((_, k) => k).sort((a, b) => xs[a] - xs[b] || a - b)) {
    let off = 0
    for (let k = 0; k < 400; k++) {
      off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (step / 2)
      if (!placed.some(([x, y]) => Math.hypot(x - xs[i], y - off) < step - 0.6)) break
    }
    placed.push([xs[i], off])
    out[i] = off
  }
  return out
}
