import { expect, test } from '../e2e/fixtures'

for (const lang of ['ru', 'en', 'es', 'zh-Hans', 'ar']) {
  test(`${lang}: all reverse citations open the right paper at the specified reading level`, async ({ page }) => {
    await page.goto(`${lang}/fundamentals/references/`)
    await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
    const result = await page.evaluate(async () => {
      const links = [...document.querySelectorAll<HTMLAnchorElement>('.fd-ref-used a')]
      const pages = new Map<string, Document>()
      const errors: string[] = []
      for (const link of links) {
        const { pathname, hash, searchParams } = new URL(link.href)
        if (!pages.has(pathname)) {
          const response = await fetch(pathname)
          if (!response.ok) throw new Error(pathname)
          pages.set(pathname, new DOMParser().parseFromString(await response.text(), 'text/html'))
        }
        const doc = pages.get(pathname)!
        const target = doc.getElementById(hash.slice(1))
        const ref = link.closest('li')!.id
        const level = searchParams.get('level') === 'advanced' ? 'advanced' : 'essentials'
        if (!target || !doc.getElementById(ref) || (
          hash.endsWith('-figures')
            ? !doc.querySelector(`.fd-cite a[href="#${ref}"]`)
            : !target.closest('.fd-' + level) || target.getAttribute('href') !== '#' + ref
        )) errors.push(ref + ' → ' + link.href)
      }
      return { errors, chapters: pages.size, links: links.length }
    })
    expect(result.chapters).toBe(6)
    expect(result.links).toBeGreaterThanOrEqual(129)
    expect(result.errors).toEqual([])

    await page.goto(`${lang}/patients/`)
    await expect(page.locator('header.site')).toHaveAttribute('data-menu', 'closed')
    await expect(page.locator('main')).not.toContainText(/\[@|\[\[|\{\{/)
    const cite = page.locator('.fd-cite a[href$="#ref-hyslop2025"]').first()
    await cite.click()
    await expect(page.locator('#ref-hyslop2025')).toBeInViewport()
    await page.goBack()
    await expect(cite).toBeFocused()
    await expect(cite).toBeInViewport()
  })
}
