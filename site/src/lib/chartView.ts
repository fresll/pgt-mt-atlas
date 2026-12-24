/** Можно ли менять масштаб: у графиков с закреплёнными осями кнопка сброса ничего бы не делала. */
export function isZoomable(layout: unknown): boolean {
  const axes = Object.entries((layout ?? {}) as object).filter(([key]) => /^[xy]axis\d*$/.test(key))
  return axes.length === 0 || axes.some(([, axis]) => !(axis as { fixedrange?: boolean } | undefined)?.fixedrange)
}
