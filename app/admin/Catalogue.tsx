import { useEffect, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import type { Product } from '../../lib/types'
import { listProducts, message } from './api'
import ProductDialog, { type Action } from './ProductDialog'
import s from './admin.module.css'

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
})
const pageSize = 12

export default function Catalogue({ onExpired }: { onExpired: () => void }) {
  const [items, setItems] = useState<Product[]>()
  const [failed, setFailed] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState<Action>()
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    listProducts()
      .then(({ products }) => {
        if (active) setItems(products)
      })
      .catch((error) => {
        if (active) setFailed(message(error))
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(timer)
  }, [notice])

  if (failed)
    return (
      <div className={s.empty}>
        <p className={s.alert} role="alert">
          {failed}
        </p>
        <button className={s.secondary} onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    )
  if (!items) return <p role="status">Loading products…</p>

  const categories = [...new Set(items.map((product) => product.category))].sort()
  const search = query.trim().toLowerCase()
  const matching = items.filter(
    (p) =>
      (!category || p.category === category) &&
      (!status || (status === 'photos' ? !p.images.length : p.stock === 0)) &&
      (!search || [p.name, p.id, p.category].some((value) => value.toLowerCase().includes(search))),
  )
  const pages = Math.max(1, Math.ceil(matching.length / pageSize))
  const current = Math.min(page, pages)
  const start = (current - 1) * pageSize

  function reset() {
    setCategory('')
    setQuery('')
    setStatus('')
    setPage(1)
  }

  function complete(updated?: Product) {
    if (!action || !items) return
    const next =
      action.type === 'add' && updated
        ? [updated, ...items]
        : updated
          ? items.map((p) => (p.id === updated.id ? updated : p))
          : items.filter((p) => p.id !== action.product?.id)
    if (action.type === 'add') reset()
    if (!next.some((p) => p.category === category)) setCategory('')
    setItems(next)
    setAction(undefined)
    setNotice(action.type === 'add' ? 'Product added' : updated ? 'Product updated' : 'Product deleted')
  }

  return (
    <>
      <div className={s.heading}>
        <div>
          <h1>Products</h1>
          <p>
            {items.length} {items.length === 1 ? 'product' : 'products'} · {categories.length}{' '}
            {categories.length === 1 ? 'category' : 'categories'}
          </p>
        </div>
        <button className={s.primary} onClick={() => setAction({ type: 'add' })}>
          <Plus size={19} /> Add product
        </button>
      </div>
      <div className={s.panel}>
        <div className={s.filters}>
          <div className={s.search}>
            <Search size={17} />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <select
            aria-label="Filter categories"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All categories</option>
            {categories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="photos">No photos</option>
            <option value="sold">Out of stock</option>
          </select>
        </div>
        {!matching.length ? (
          <div className={s.empty}>
            <p>
              {items.length
                ? 'No products match those filters.'
                : 'Add your first product to start your catalogue.'}
            </p>
            {items.length > 0 && (
              <button className={s.secondary} onClick={reset}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <table className={s.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {matching.slice(start, start + pageSize).map((p) => (
                <tr key={p.id}>
                  <td>
                    <button
                      className={s.product}
                      onClick={() => setAction({ type: 'edit', product: p })}
                    >
                      <span className={s.thumb}>
                        {p.images.length ? <img alt="" src={p.images[0]} /> : <ImageIcon size={19} />}
                      </span>
                      <span>
                        {p.name}
                        <small>
                          {p.images.length
                            ? p.images.length + (p.images.length === 1 ? ' photo' : ' photos')
                            : 'No photos'}
                        </small>
                      </span>
                    </button>
                  </td>
                  <td>{p.category}</td>
                  <td>{currency.format(p.price)}</td>
                  <td>
                    {p.stock === null ? (
                      <span className={s.muted}>Untracked</span>
                    ) : p.stock === 0 ? (
                      <span className={s.sold}>Out of stock</span>
                    ) : (
                      p.stock + ' in stock'
                    )}
                  </td>
                  <td>
                    <div className={s.actions}>
                      <button
                        className={s.icon}
                        aria-label={'Edit ' + p.name}
                        title="Edit product"
                        onClick={() => setAction({ type: 'edit', product: p })}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className={s.remove}
                        aria-label={'Delete ' + p.name}
                        title="Delete product"
                        onClick={() => setAction({ type: 'delete', product: p })}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {matching.length > 0 && (
          <div className={s.pagination}>
            <span>
              {start + 1}–{Math.min(start + pageSize, matching.length)} of {matching.length} products
            </span>
            {pages > 1 && (
              <div className={s.actions}>
                <button
                  className={s.icon}
                  aria-label="Previous page"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <span>
                  {current} / {pages}
                </span>
                <button
                  className={s.icon}
                  aria-label="Next page"
                  disabled={current === pages}
                  onClick={() => setPage(current + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {action && (
        <ProductDialog
          action={action}
          categories={categories}
          onClose={() => setAction(undefined)}
          onComplete={complete}
          onExpired={onExpired}
        />
      )}
      {notice && (
        <div className={s.notice} role="status">
          <Check size={18} /> {notice}
          <button aria-label="Dismiss" className={s.icon} onClick={() => setNotice('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </>
  )
}
