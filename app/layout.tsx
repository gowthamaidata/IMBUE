import '@fontsource-variable/dm-sans'
import '@fontsource-variable/manrope'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/playfair-display/wght-italic.css'
import './base.css'
import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'IMBUE Creations | Shape Your Ideas',
  description:
    'Explore 3D-printed keychains, home decor and everyday accessories from IMBUE Creations. Request a custom print or order directly on WhatsApp.',
  icons: { icon: '/mark.svg' },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
