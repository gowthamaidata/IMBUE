import { existsSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test.use({
  launchOptions: {
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  },
})
test('interactive 3D studio uses live models and passes selected design into WhatsApp', async ({
  page,
}) => {
  test.setTimeout(120000)
  const exceptions: string[] = []
  page.on('pageerror', (e) => exceptions.push(e.message))
  await page.goto('/')
  const live = page.locator('.is-live canvas')
  await expect(live).toBeVisible({ timeout: 30000 })
  await page.getByLabel('Play animation', { exact: true }).click()
  const first = await live.screenshot()
  await expect
    .poll(async () => first.equals(await live.screenshot()), { timeout: 20000, intervals: [400, 900] })
    .toBe(false)
  await page.getByLabel('Pause animation').click()
  await page.getByText('View in 3D').click()
  const studio = page.getByRole('dialog')
  const canvas = studio.locator('canvas')
  await expect(canvas).toBeVisible()
  await studio.getByRole('button', { name: 'Elephant' }).click()
  await studio.getByRole('button', { name: 'Pink' }).click()
  await expect(studio.locator('a')).toHaveAttribute('href', /elephant.*pink/)
  await expect(studio.getByText('Colour · Pink')).toBeVisible()
  await page.waitForTimeout(500)
  const before = await canvas.screenshot()
  await canvas.press('ArrowLeft')
  await expect
    .poll(async () => before.equals(await canvas.screenshot()), {
      timeout: 20000,
      intervals: [400, 900],
    })
    .toBe(false)
  await studio.getByRole('button', { name: 'Zoom in' }).click()
  await studio.getByRole('button', { name: 'Close' }).click()
  await expect(studio).toHaveCount(0)
  expect(exceptions).toEqual([])
})

test('shop works when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args])
      },
    })
  })
  await page.goto('/')
  await expect(page.locator('.studio .still')).toBeVisible()
  await expect(page.getByText('View in 3D')).toHaveCount(0)
  await page.getByRole('button', { name: 'View Pinwheel Keychain' }).click()
  await expect(page.getByRole('dialog').getByText('Add to bag')).toBeVisible()
})
