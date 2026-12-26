import type { Product } from './types'
export const phone = '919344898682'
export const whatsapp = (message: string) =>
  'https://wa.me/' + phone + '?text=' + encodeURIComponent(message)
export const money = (value: number) => '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 })
export type Line = { id: string; qty: number; colour: string; notes: string }
export type Item = Line & { product: Product }
export const subtotal = (items: Item[]) =>
  items.reduce((sum, row) => sum + Math.round(row.product.price * 100) * row.qty, 0) / 100
export function order(items: Item[]) {
  const text = items
    .map(({ product: p, qty, colour, notes }, index) =>
      [
        index + 1 + '. ' + p.name + ' (' + p.id + ')',
        qty + ' × ' + money(p.price) + ' = ' + money(qty * p.price),
        colour && 'Colour: ' + colour,
        notes && 'Notes: ' + notes,
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\n')
  return whatsapp(
    [
      'Hi IMBUE! I’d like to order the following items:',
      text,
      'Subtotal: ' + money(subtotal(items)),
      'Please confirm availability, packing, delivery charges and the final amount.',
    ].join('\n\n'),
  )
}
export const categories: Record<string, { art: string; label: string; tone: string }> = {
  Keychains: { art: 'pinwheel', label: 'Keychains', tone: 'lemon' },
  'Home Decor': { art: 'decor', label: 'Home Decor', tone: 'mint' },
  'Travel accessories': { art: 'travel', label: 'Travel Accessories', tone: 'coral' },
  'Household Collections': { art: 'home', label: 'Household', tone: 'lilac' },
}
export function category(name: string) {
  return Object.hasOwn(categories, name) ? categories[name] : { art: 'plant', label: name, tone: 'sky' }
}
export const matches = (p: Product, query: string) =>
  [p.name, p.category, p.id].join(' ').toLowerCase().includes(query.toLowerCase().trim())

export function summary(p: Product) {
  const text = p.description
    .replace(
      /^(All|Custom) colou?rs available (Packing )?\+ Delivery Charges (Applicable|Additional)\s*/i,
      '',
    )
    .replace(/DM us to order yours!.*/, '')
    .trim()
  return (
    text ||
    (/colou?rs available/i.test(p.description)
      ? 'Choose your favourite colour, or ask us for a recommendation on WhatsApp.'
      : '')
  )
}
