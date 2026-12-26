import { test, expect } from '@playwright/test'
import { existsSync } from 'node:fs'

test.use({
  launchOptions: {
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  },
})

for (const [name, id] of [
  ['Pinwheel Keychain', 'pinwheel-keychain'],
  ['Star Keychain', 'star-keychain'],
]) {
  test(name + ' opens its own model on demand and orders the configured print', async ({ page }) => {
    test.setTimeout(120000)
    const requests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/models/') && request.url().endsWith('.glb'))
        requests.push(new URL(request.url()).pathname)
    })
    await page.goto('/')
    await page.getByRole('button', { name: 'View ' + name, exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Customisation notes').fill('Tamil · அ')
    await dialog.getByRole('button', { name: 'Increase quantity' }).click()
    expect(requests).toEqual([])
    await dialog.getByRole('button', { name: 'View in 3D' }).click()
    const canvas = dialog.locator('canvas')
    await expect(dialog.getByRole('button', { name: 'Reset view' })).toBeVisible({ timeout: 35000 })
    expect(requests).toEqual(['/models/' + id + '.glb'])
    const initial = await canvas.screenshot()
    await canvas.press('ArrowRight')
    await expect
      .poll(async () => initial.equals(await canvas.screenshot()), { timeout: 12000 })
      .toBe(false)
    await dialog.getByRole('button', { name: 'Zoom in' }).click()
    await dialog.getByRole('button', { name: 'Reset view' }).click()
    const reset = await canvas.screenshot()
    await dialog.getByRole('button', { name: 'Coral', exact: true }).click()
    await expect
      .poll(async () => reset.equals(await canvas.screenshot()), { timeout: 12000 })
      .toBe(false)
    await dialog.getByRole('button', { name: 'Back to image' }).click()
    await expect(canvas).toHaveCount(0)
    await expect(dialog.getByLabel('Colour preference')).toHaveValue('Coral')
    await expect(dialog.getByLabel('Customisation notes')).toHaveValue('Tamil · அ')
    await dialog.getByRole('button', { name: 'Add to bag' }).click()
    const link = await dialog.getByRole('link', { name: 'Checkout via WhatsApp' }).getAttribute('href')
    const draft = new URL(link!).searchParams.get('text')
    expect(draft).toContain(name)
    expect(draft).toContain('2 ×')
    expect(draft).toContain('Coral')
    expect(draft).toContain('Tamil · அ')
  })
}

test('unavailable models keep the static image and ordering controls', async ({ page }) => {
  await page.route('**/models/*.glb', (route) => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'View Pinwheel Keychain' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'View in 3D' }).click()
  await expect(dialog.getByText(/3D preview unavailable/)).toBeVisible({ timeout: 20000 })
  await expect(dialog.getByAltText('Pinwheel Keychain design preview')).toBeVisible()
  await dialog.getByRole('button', { name: 'Add to bag' }).click()
  await expect(dialog.getByRole('link', { name: 'Checkout via WhatsApp' })).toBeVisible()
})

test('the full sample collection opens on demand', async ({ page }) => {
  test.setTimeout(180000)
  await page.goto('/')
  for (const name of [
    'Canoe Keychain',
    'The Heartkeeper',
    'Charming Elephant Pair',
    'TwistGo Toothbrush Holder',
    'Meow Hook',
    'Tripod Tray',
  ]) {
    await page.getByRole('button', { name: 'View ' + name, exact: true }).click()
    const panel = page.getByRole('dialog')
    await panel.getByRole('button', { name: 'View in 3D' }).click()
    await expect(panel.getByRole('button', { name: 'Reset view' })).toBeVisible({ timeout: 30000 })
    await panel.getByRole('button', { name: 'Coral', exact: true }).click()
    await panel.getByRole('button', { name: 'Back to image' }).click()
    await expect(panel.getByLabel('Colour preference')).toHaveValue('Coral')
    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
  }
})
