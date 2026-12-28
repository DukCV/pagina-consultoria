import { expect, test } from '@playwright/test'
import { openSite } from './helpers.js'

const tabsOf = (page) =>
  page.getByRole('group', { name: 'Seleccionar especialidad tecnológica' }).getByRole('button')

/** Avance (0–1) de la línea lima de la pestaña activa. */
const progressOf = (page) =>
  page.locator('[data-ov-progress]').evaluate((bar) => new DOMMatrix(getComputedStyle(bar).transform).a)

test.describe('hero: composición', () => {
  test('el header es transparente sobre el hero y toma fondo al desplazarse', async ({ page }) => {
    await openSite(page)
    const header = page.locator('header')
    await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    const box = await page.locator('section.ov-hero').boundingBox()
    expect(box.y).toBe(0)
    expect(box.height).toBeGreaterThanOrEqual(page.viewportSize().height - 1)

    await page.evaluate(() => window.scrollTo({ top: 200, behavior: 'instant' }))
    await expect(header).toHaveAttribute('data-scrolled', 'true')
    await expect(header).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })

  test('en calidad completa el header desenfoca el fondo al desplazarse', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mismo estilo en móvil')
    await openSite(page, { quality: 'full' })
    await page.evaluate(() => window.scrollTo({ top: 200, behavior: 'instant' }))
    await expect(page.locator('header')).toHaveCSS('backdrop-filter', 'blur(12px)')
    // Casi opaco: el texto que pasa por detrás no ensucia el logotipo
    const alpha = () => page.locator('header').evaluate((header) => Number.parseFloat(getComputedStyle(header).backgroundColor.split('/')[1]))
    await expect.poll(alpha).toBeCloseTo(0.88, 2)
  })

  test('cada pestaña lleva número y nombre, y elegirla releva título y contador sin mover el lema', async ({ page }) => {
    await openSite(page)
    const headline = page.getByRole('heading', { level: 1 })
    const before = await headline.boundingBox()

    await page.getByRole('button', { name: '03 Automatizaciones con IA' }).click()
    await expect(tabsOf(page).nth(2)).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('heading', { level: 2, name: 'Automatizaciones con IA', exact: true })).toBeVisible()
    // El texto saliente se retira al terminar el relevo
    await expect(page.locator('.ov-swap__out')).toHaveCount(0)
    expect(await headline.boundingBox()).toEqual(before)
  })
})

test.describe('hero: pausa inteligente', () => {
  test.skip(({ isMobile }) => isMobile, 'requiere puntero con hover')

  for (const area of ['ilustración', 'pestañas']) {
    test(`el cursor sobre ${area} congela la barra y al salir continúa desde el mismo punto`, async ({ page }) => {
      await openSite(page)
      await expect.poll(() => progressOf(page)).toBeGreaterThan(0.05)

      if (area === 'ilustración') await page.locator('[data-ov-scene-area]').hover()
      else await tabsOf(page).nth(3).hover()
      await page.waitForTimeout(700)
      const frozen = await progressOf(page)
      await page.waitForTimeout(500)
      expect(await progressOf(page)).toBe(frozen)
      expect(frozen).toBeGreaterThan(0.05)

      await page.mouse.move(400, 40)
      await expect.poll(() => progressOf(page)).toBeGreaterThan(frozen)
      await expect(tabsOf(page).nth(0)).toHaveAttribute('aria-current', 'true')
    })
  }

  test('al llenarse la barra avanza a la siguiente especialidad', async ({ page }) => {
    await openSite(page)
    await expect(tabsOf(page).nth(1)).toHaveAttribute('aria-current', 'true', { timeout: 12_000 })
    expect(await progressOf(page)).toBeLessThan(0.3)
  })
})

test.describe('hero: movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' })

  test('sin recorrido automático ni relevos: el cambio es inmediato y la barra queda llena', async ({ page }) => {
    await openSite(page, { quality: 'adaptive' })
    await tabsOf(page).nth(4).click()
    await expect(page.locator('.ov-swap__out')).toHaveCount(0)
    expect(await progressOf(page)).toBe(1)
    await expect(page.getByRole('button', { name: 'Pausar recorrido automático' })).toHaveCount(0)
  })
})
