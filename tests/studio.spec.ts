import { existsSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'

test.use({
  reducedMotion: 'reduce',
  launchOptions: {
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  },
})

async function checkHeroPlayback(page: Page) {
  const video = page.locator('video')
  await expect(video).toBeVisible()
  await expect(video).toHaveAttribute('poster', /\S/)
  await expect(video).toHaveJSProperty('paused', true)
  await expect(video).toHaveJSProperty('currentTime', 0)
  await page.getByRole('button', { name: 'Play animation', exact: true }).click()
  await expect(video).toHaveJSProperty('paused', false)
  await expect(video).toHaveJSProperty('muted', true)
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 20000 })
    .toBeGreaterThan(0.15)
  await page.getByRole('button', { name: 'Pause animation', exact: true }).click()
  await expect(video).toHaveJSProperty('paused', true)
}

test('hero starts on a poster and the interactive viewer passes the design into WhatsApp', async ({
  page,
}) => {
  test.setTimeout(120000)
  const exceptions: string[] = []
  page.on('pageerror', (e) => exceptions.push(e.message))
  await page.goto('/')
  await checkHeroPlayback(page)
  await page.getByRole('button', { name: 'View in 3D' }).click()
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

test('the hero video and shop work without WebGL and the viewer explains the limitation', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (type: string, ...args: unknown[]) {
        return type.includes('webgl') ? null : Reflect.apply(original, this, [type, ...args])
      },
    })
  })
  await page.goto('/')
  await checkHeroPlayback(page)
  await page.getByRole('button', { name: 'View in 3D' }).click()
  const studio = page.getByRole('dialog')
  await expect(studio.getByText('3D preview unavailable on this device.')).toBeVisible()
  await expect(studio.locator('canvas')).toBeHidden()
  await expect(
    studio.getByRole('button', { name: /Zoom in|Zoom out|Play animation|Pause animation/ }),
  ).toHaveCount(0)
  await studio.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'View Pinwheel Keychain' }).click()
  await expect(page.getByRole('dialog').getByText('Add to bag')).toBeVisible()
})
