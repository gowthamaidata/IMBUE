import { test, expect, type Locator } from '@playwright/test'
import catalogue from '../lib/products.json'

async function checkWidth(container: Locator) {
  await expect
    .poll(() => container.evaluate((node) => node.scrollWidth - node.clientWidth))
    .toBeLessThanOrEqual(1)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
})

test('the shop displays the catalogue and reachable navigation controls', async ({ page }) => {
  await checkWidth(page.locator('html'))
  for (const name of ['Search', 'Wishlist', 'Shopping bag']) {
    await page.getByRole('button', { name, exact: true }).click({ trial: true })
  }
  await page.getByText('Shop collection', { exact: true }).click()
  for (const { name } of catalogue) {
    await expect(page.getByRole('button', { name: 'View ' + name, exact: true })).toBeVisible()
  }
  for (const url of [
    'instagram.com/imbue.in',
    'youtube.com/@imbue_3d_creations',
    'facebook.com/share/19cyD2UApv',
  ]) {
    await expect(page.locator(`a[href*="${url}"]`).first()).toBeAttached()
  }
})

test('search narrows results to the requested product', async ({ page }) => {
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const search = page.getByRole('searchbox')
  await search.fill('pINwheel')
  const results = page.getByRole('dialog')
  await expect(results).toContainText('Pinwheel Keychain')
  await expect(results).not.toContainText('Canoe Keychain')
  await checkWidth(results)
})

test('wishlist survives reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Save Pinwheel Keychain', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Wishlist', exact: true }).click()
  const wishlist = page.getByRole('dialog')
  await expect(wishlist).toContainText('Pinwheel Keychain')
  await expect(wishlist).not.toContainText('Canoe Keychain')
})

test('two personalised items survive reload and produce the correct WhatsApp draft', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'View Pinwheel Keychain' }).click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByText('₹20', { exact: true })).toBeVisible()
  await checkWidth(panel)
  await panel.getByRole('button', { name: 'Increase quantity' }).click()
  await panel.getByLabel('Colour preference').fill('Blue')
  const notes = 'அன்பு & Jan #1'
  await panel.getByLabel('Customisation notes').fill(notes)
  await panel.getByRole('button', { name: /Add to bag/i }).click()
  const checkout = panel.getByRole('link', { name: /Checkout via WhatsApp/i })
  await expect(checkout).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Shopping bag', exact: true }).click()
  await expect(panel.getByText('₹40', { exact: true }).last()).toBeVisible()
  await checkWidth(panel)
  // Inspect the link without opening WhatsApp or submitting an order.
  await checkout.click({ trial: true })
  const url = new URL((await checkout.getAttribute('href'))!)
  expect(url.origin + url.pathname).toBe('https://wa.me/919344898682')
  const draft = url.searchParams.get('text')
  expect(draft).toContain('Pinwheel Keychain')
  expect(draft).toContain('Blue')
  expect(draft).toContain(notes)
  expect(draft).toMatch(/₹\s*40\b/)
})

test('multi-item bag recalculates and updates the draft after editing and removing products', async ({
  page,
}) => {
  const panel = page.getByRole('dialog')
  const checkout = panel.getByRole('link', { name: 'Checkout via WhatsApp' })
  const readDraft = async () => new URL((await checkout.getAttribute('href'))!).searchParams.get('text')
  await page.getByRole('button', { name: 'View Star Keychain' }).click()
  await panel.getByRole('button', { name: 'Add to bag' }).click()
  await panel.getByRole('button', { name: 'Continue shopping' }).click()
  await page.getByRole('button', { name: 'View Meow Hook' }).click()
  await panel.getByRole('button', { name: 'Add to bag' }).click()
  await expect(panel.getByText('₹69', { exact: true })).toBeVisible()
  await panel.getByRole('button', { name: 'Edit Meow Hook' }).click()
  await panel.getByLabel('Colour preference').fill('Coral')
  await panel.getByRole('button', { name: 'Increase quantity' }).click()
  await panel.getByRole('button', { name: 'Update bag' }).click()
  await expect(panel.getByText('₹108', { exact: true })).toBeVisible()
  const updated = await readDraft()
  expect(updated).toContain('Star Keychain')
  expect(updated).toContain('Meow Hook')
  expect(updated).toContain('2 × ₹39 = ₹78')
  expect(updated).toContain('Colour: Coral')
  expect(updated).toContain('Subtotal: ₹108')
  await panel.getByRole('button', { name: 'Remove Star Keychain' }).click()
  expect(await readDraft()).not.toContain('Star Keychain')
  expect(await readDraft()).toContain('Subtotal: ₹78')
  await panel.getByRole('button', { name: 'Remove Meow Hook' }).click()
  await expect(panel).toContainText('Your bag is empty')
  await expect(checkout).toHaveCount(0)
})

test('custom-order enquiry preserves the design brief and bulk quantity in WhatsApp', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Custom order', exact: true }).click()
  const panel = page.getByRole('dialog')
  const brief = 'Nameboard for தீபா & Ravi\nSize 12 × 8 cm, #3'
  await panel.getByLabel('Your idea').fill(brief)
  await panel.getByRole('spinbutton', { name: 'Quantity' }).fill('25')
  await checkWidth(panel)
  const enquire = panel.getByRole('link', { name: 'Enquire on WhatsApp' })
  await enquire.click({ trial: true })
  const url = new URL((await enquire.getAttribute('href'))!)
  expect(url.origin + url.pathname).toBe('https://wa.me/919344898682')
  const draft = url.searchParams.get('text')
  expect(draft).toContain(brief)
  expect(draft).toContain('Quantity: 25')
})
