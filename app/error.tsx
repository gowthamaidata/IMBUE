'use client'
export default function StoreError({ reset }: { reset: () => void }) {
  return (
    <main style={{ maxWidth: 540, margin: '14vh auto', padding: 24 }}>
      <img src="/mark.svg" width={42} alt="Imbue" />
      <h1>We couldn’t load the shop.</h1>
      <p>Please try again or contact IMBUE directly.</p>
      <button onClick={reset}>Try again</button> ·{' '}
      <a style={{ textDecoration: 'underline' }} href="https://wa.me/919344898682">
        Chat on WhatsApp
      </a>
    </main>
  )
}
