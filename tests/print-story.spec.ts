import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
test.use({
  launchOptions: {
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  },
})
test('reduced motion keeps the studio under manual control', async ({ page }) => {
  await page.goto('/#process')
  const dial = page.getByRole('slider', { name: 'Print layer' })
  await expect(dial).toHaveValue('110', { timeout: 18000 })
  const studio = page.locator('#process')
  await studio.getByRole('button', { name: /Base/ }).click()
  await expect(dial).toHaveValue('1')
  await dial.press('End')
  await expect(dial).toHaveValue('160')
  await expect(studio.getByRole('heading', { name: 'The final pass' })).toBeVisible()
  await expect(page.locator('.process canvas')).toBeVisible({ timeout: 30000 })
})
test('scroll grows the object and enters its opening, with a direct link back to shopping', async ({
  page,
}) => {
  test.setTimeout(100000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const scrollToStage = async (fraction: number) =>
    page.locator('#process').evaluate((s, p) => {
      const panel = s.querySelector<HTMLElement>('.process-pin')!
      const top =
        window.scrollY + s.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).top)
      window.scrollTo({
        top: top + p * (s.getBoundingClientRect().height - panel.offsetHeight),
        behavior: 'instant',
      })
    }, fraction)
  const canvas = page.locator('#process canvas')
  await scrollToStage(0.28)
  await expect(canvas).toBeVisible({ timeout: 30000 })
  await expect(page.locator('.phase-buttons button[aria-pressed=true]')).toHaveText(/Body/)
  const part = await canvas.screenshot()
  await scrollToStage(0.8)
  await expect(page.getByRole('slider', { name: 'Print layer' })).toHaveValue('160')
  await expect.poll(async () => part.equals(await canvas.screenshot())).toBe(false)
  await scrollToStage(1)
  const link = page.getByRole('link', { name: 'Shop the collection' })
  await link.click()
  await expect(page.locator('#categories')).toBeInViewport()
  expect(errors).toEqual([])
})

test('the finish follows the vase into the print study and viewer', async ({ page }) => {
  await page.goto('/')
  const finish = page.getByRole('button', { name: 'Pewter', exact: true })
  await finish.click()
  await expect(finish).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#process .micro')).toContainText('Pewter')
  await page.getByRole('button', { name: 'View in 3D' }).click()
  await expect(page.getByRole('dialog').getByText('Colour · Pewter')).toBeVisible()
})
