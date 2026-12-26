import Sketch from './Sketch'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { category, money, order, summary, whatsapp, type Line } from '@/lib/shop'
import type { Product } from '@/lib/types'
import { productModels } from '@/lib/product-models'
import { ProductModel } from './ProductModel'
import modelStyles from './ProductModel.module.css'

export function Brand() {
  return (
    <a href="/" className="brand" aria-label="IMBUE home">
      <img src="/mark.svg" alt="" />
      <span>
        IMBUE<small>SHAPE YOUR IDEAS</small>
      </span>
    </a>
  )
}
export function WhatsApp({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M2.4 11.8a9.6 9.6 0 1 1 4.8 8.32L2 21.6l1.45-5.13A9.6 9.6 0 0 1 2.4 11.8Zm9.6-8a8 8 0 0 0-6.86 12.13l.18.31-.88 3.04 3.01-.83.3.17A8 8 0 1 0 12 3.8Z"
      />
      <path d="M8.4 7.4q.55-.5 1.38-.16l1.03 2.3c.16.35-.18.76-.71 1.32-.15.16-.12.38 0 .6a8 8 0 0 0 3.17 2.72c.27.1.41.07.56-.12l.92-1.12q.2-.3.62-.12l2.08 1c.41.19.35.62.26 1.01-.17.92-1.15 1.72-2.41 1.73-2.17-.05-4.71-1.59-6.4-3.8-1.33-1.75-2.06-3.76-.5-5.36Z" />
    </svg>
  )
}
export function Modal({
  children,
  label,
  close,
  style = '',
}: {
  children: ReactNode
  label: string
  close: () => void
  style?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    const before = document.activeElement
    d.showModal()
    document.body.style.overflow = 'hidden'
    d.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return () => {
      d.close()
      document.body.style.overflow = ''
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'popup ' + style}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="popup-inner">
        <button className="icon close" onClick={close} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function Picture({ p, index = 0 }: { p: Product; index?: number }) {
  const model = productModels.get(p.id)
  if (model && !p.images[index])
    return (
      <div className={modelStyles.preview}>
        <img className="photo" src={model.poster} alt={p.name + ' sample render'} loading="lazy" />
        <span className={modelStyles.badge}>
          <Box size={14} />
          3D preview
        </span>
      </div>
    )
  if (p.images[index]) return <img className="photo" src={p.images[index]} alt={p.name} loading="lazy" />
  return (
    <div className={'awaiting ' + category(p.category).tone} aria-label="Product photo coming soon">
      <Sketch id={p.id} />
      <span>Photo coming soon</span>
    </div>
  )
}
export function Counter({ value, set, max }: { value: number; set: (n: number) => void; max: number }) {
  return (
    <div className="counter">
      <button aria-label="Decrease quantity" disabled={value <= 1} onClick={() => set(value - 1)}>
        <Minus size={16} />
      </button>
      <output>{value}</output>
      <button aria-label="Increase quantity" disabled={value >= max} onClick={() => set(value + 1)}>
        <Plus size={16} />
      </button>
    </div>
  )
}
export function Save({ saved, p, onSave }: { saved: boolean; p: Product; onSave: () => void }) {
  return (
    <button
      className={'icon save' + (saved ? ' selected' : '')}
      aria-label={saved ? 'Remove ' + p.name + ' from wishlist' : 'Save ' + p.name}
      aria-pressed={saved}
      onClick={onSave}
    >
      <Heart size={20} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

export function ProductView({
  p,
  add,
  saved,
  save,
  available,
  existing,
}: {
  p: Product
  add: (l: Line) => void
  saved: boolean
  save: () => void
  available: number
  existing?: Line
}) {
  const [index, select] = useState(0),
    [zoom, toggle] = useState(false)
  const [qty, setQty] = useState(existing?.qty ?? 1),
    [colour, setColour] = useState(existing?.colour ?? ''),
    [notes, setNotes] = useState(existing?.notes ?? '')
  const line = { id: p.id, qty, colour: colour.trim(), notes: notes.trim() }
  const asset = productModels.get(p.id)
  const media = (
    <>
      <div className={zoom ? 'magnify' : ''}>
        <Picture p={p} index={index} />
      </div>
      {!!p.images.length && (
        <button
          className="icon zoom"
          onClick={() => toggle(!zoom)}
          aria-label={zoom ? 'Zoom out' : 'Zoom in'}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
      )}
      {p.images.length > 1 && (
        <div className="slider">
          <button
            className="icon"
            aria-label="Previous photo"
            onClick={() => select((index + p.images.length - 1) % p.images.length)}
          >
            <ChevronLeft />
          </button>
          <span>
            {index + 1} / {p.images.length}
          </span>
          <button
            className="icon"
            aria-label="Next photo"
            onClick={() => select((index + 1) % p.images.length)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </>
  )
  return (
    <div className="product-focus">
      {asset ? (
        <ProductModel asset={asset} name={p.name} colour={colour} choose={setColour}>
          {media}
        </ProductModel>
      ) : (
        <div className="gallery">{media}</div>
      )}
      <section className="product-copy">
        <div className="eyebrow">{category(p.category).label}</div>
        <h2>{p.name}</h2>
        <div className="price">
          {money(p.price)}
          <Save saved={saved} p={p} onSave={save} />
        </div>
        {summary(p) && <p className="description">{summary(p)}</p>}
        {available > 0 ? (
          <>
            <div className="custom-fields">
              <label>
                Colour preference
                <input
                  value={colour}
                  maxLength={50}
                  placeholder="Any colour"
                  onChange={(e) => setColour(e.target.value)}
                />
              </label>
              <label>
                Customisation notes
                <input
                  value={notes}
                  maxLength={200}
                  placeholder="Name, size or special requests"
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
            </div>
            <div className="purchase">
              <Counter value={qty} set={setQty} max={available} />
              <button className="pill primary" onClick={() => add(line)}>
                {existing ? <Check size={18} /> : <ShoppingBag size={18} />}
                {existing ? 'Update bag' : 'Add to bag'}
              </button>
            </div>
            {!existing && (
              <a
                className="pill whatsapp"
                target="_blank"
                rel="noopener noreferrer"
                href={order([{ ...line, product: p }])}
              >
                <WhatsApp />
                Buy on WhatsApp
              </a>
            )}
            <small>We’ll confirm custom requests, packing and delivery charges on WhatsApp.</small>
          </>
        ) : (
          <p>{p.stock === 0 ? 'Out of stock' : 'All available stock is in your bag.'}</p>
        )}
      </section>
    </div>
  )
}
export function CustomOrder() {
  const [details, set] = useState(''),
    [count, setCount] = useState(1)
  return (
    <section className="sheet">
      <div className="eyebrow">Made for you</div>
      <h2>Custom order</h2>
      <p>
        From a one-off gift to a bulk order, tell us what you’d like to print. You can attach reference
        photos in WhatsApp.
      </p>
      <div className="custom-fields">
        <label>
          Your idea
          <textarea
            rows={4}
            maxLength={600}
            placeholder="A nameboard, a planter, your own design…"
            value={details}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Quantity
          <input
            min="1"
            max="99999"
            type="number"
            value={count || ''}
            onChange={(e) => setCount(Math.min(99999, Math.max(0, Math.floor(Number(e.target.value)))))}
          />
        </label>
        <a
          className="pill whatsapp"
          target="_blank"
          rel="noopener noreferrer"
          href={whatsapp(
            'Hi IMBUE! I’d like a quote for a custom 3D print.\n' +
              details.trim() +
              '\nQuantity: ' +
              (count || 1),
          )}
        >
          <WhatsApp />
          Enquire on WhatsApp
        </a>
      </div>
    </section>
  )
}
