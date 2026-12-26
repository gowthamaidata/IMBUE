'use client'
import { useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Heart,
  ArrowDown,
  Menu,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import { filaments } from '@/lib/filaments'
import PrintStory from './PrintStory'
import { BlurText } from './BlurText'
import StudioView from './Studio'
import type { Product } from '@/lib/types'
import {
  money,
  whatsapp,
  phone,
  order,
  subtotal,
  categories,
  category,
  matches,
  type Item,
  type Line,
} from '@/lib/shop'
import { Brand, Modal, Save, WhatsApp, Picture, ProductView, CustomOrder, Counter } from './ShopUI'

type Panel = 'bag' | 'wishlist' | 'search' | 'product' | 'custom' | 'menu' | null
const all = 'All products'
const key = 'imbue-shop-v1'
const socials = [
  ['Instagram', 'https://www.instagram.com/imbue.in'],
  ['YouTube', 'https://youtube.com/@imbue_3d_creations'],
  ['Facebook', 'https://www.facebook.com/share/19cyD2UApv'],
]

export default function Store({ products }: { products: Product[] }) {
  const [finish, setFinish] = useState(filaments[0])
  const byId = new Map(products.map((p) => [p.id, p]))
  const groups = [...new Set(products.map((p) => p.category))]
  const rank = Object.keys(categories)
  groups.sort(
    (a, b) => (rank.includes(a) ? rank.indexOf(a) : 100) - (rank.includes(b) ? rank.indexOf(b) : 100),
  )
  const [lines, setLines] = useState<Line[]>([]),
    [saved, setSaved] = useState<string[]>([])
  const [ready, setReady] = useState(false),
    [panel, setPanel] = useState<Panel>(null)
  const [selected, setSelected] = useState(''),
    [edit, setEdit] = useState(-1)
  const [group, filter] = useState(all),
    [sort, sortBy] = useState('Featured'),
    [limit, show] = useState(12)
  const [query, search] = useState(''),
    [expanded, expand] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const [section, go] = useState('home')
  const [notice, setNotice] = useState('')
  const product = byId.get(selected)
  const items: Item[] = lines.flatMap((row) => {
    const product = byId.get(row.id)
    return product ? [{ ...row, product }] : []
  })
  const count = items.reduce((n, r) => n + r.qty, 0)
  const available = (p: Product, except = -1) =>
    Math.max(
      0,
      (p.stock ?? 99999) - items.reduce((n, r, i) => (i !== except && r.id === p.id ? n + r.qty : n), 0),
    )
  const save = (id: string) =>
    setSaved((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]))
  const close = () => setPanel(null)
  function view(p: Product, index = -1) {
    setSelected(p.id)
    setEdit(index)
    setPanel('product')
  }
  function add(line: Line) {
    const rows = lines.filter((_, i) => i !== edit)
    const same = rows.findIndex(
      (r) => r.id === line.id && r.colour === line.colour && r.notes === line.notes,
    )
    if (same !== -1) rows[same] = { ...line, qty: line.qty + rows[same].qty }
    else rows.splice(edit === -1 ? rows.length : edit, 0, line)
    setLines(rows)
    setPanel('bag')
  }
  function browse(name = all) {
    filter(name)
    show(12)
    expand(false)
    close()
    requestAnimationFrame(() => document.getElementById('products')?.scrollIntoView())
  }
  function open(next: Panel) {
    expand(false)
    search('')
    setPanel(next)
  }
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? '{}')
      if (Array.isArray(data.saved)) setSaved(data.saved.filter((id: string) => byId.has(id)))
      if (Array.isArray(data.lines)) {
        const restored: Line[] = []
        const stock = new Map(products.map((p) => [p.id, p.stock ?? 99999]))
        for (const row of data.lines) {
          if (
            !row ||
            !Number.isSafeInteger(row.qty) ||
            typeof row.colour !== 'string' ||
            typeof row.notes !== 'string'
          )
            continue
          const left = stock.get(row.id) ?? 0
          const qty = Math.min(row.qty, left)
          if (qty !== row.qty) setNotice('Your bag was updated to match current availability.')
          if (qty > 0) {
            restored.push({ ...row, qty })
            stock.set(row.id, left - qty)
          }
        }
        setLines(restored)
      }
    } catch {}
    setReady(true)
    function menu(e: Event) {
      if (!listRef.current?.contains(e.target as Node)) expand(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') expand(false)
    }
    function active() {
      go(
        (document.getElementById('about')?.getBoundingClientRect().top ?? 9999) <
          window.innerHeight * 0.65
          ? 'about'
          : (document.getElementById('categories')?.getBoundingClientRect().top ?? 9999) < 135
            ? 'shop'
            : 'home',
      )
    }
    document.addEventListener('pointerdown', menu)
    window.addEventListener('keydown', escape)
    window.addEventListener('scroll', active)
    active()
    return () => {
      document.removeEventListener('pointerdown', menu)
      window.removeEventListener('keydown', escape)
      window.removeEventListener('scroll', active)
    }
  }, [])
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify({ lines, saved }))
      } catch {}
  }, [ready, lines, saved])

  const visible = products.filter((p) => group === all || group === p.category)
  if (sort !== 'Featured')
    visible.sort((a, b) =>
      sort === 'Name'
        ? a.name.localeCompare(b.name)
        : sort === 'Low'
          ? a.price - b.price
          : b.price - a.price,
    )
  const results = products.filter((p) => (panel === 'search' ? matches(p, query) : saved.includes(p.id)))
  const action = (p: Product) => <Save saved={saved.includes(p.id)} p={p} onSave={() => save(p.id)} />
  const categoryLinks = [all, ...groups].map((c) => (
    <button key={c} onClick={() => browse(c)}>
      {category(c).label}
    </button>
  ))
  return (
    <div className="store" id="home">
      <header>
        <div className="wrap nav">
          <button className="icon hamburger" aria-label="Menu" onClick={() => open('menu')}>
            <Menu />
          </button>
          <Brand />
          <nav>
            <a className={section === 'home' ? 'active' : ''} href="#home">
              Home
            </a>
            <div
              ref={listRef}
              className="nav-shop"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) expand(false)
              }}
            >
              <button
                className={section === 'shop' || expanded ? 'active' : ''}
                aria-expanded={expanded}
                onClick={() => expand(!expanded)}
              >
                Shop <ChevronDown size={15} />
              </button>
              {expanded && <div className="dropdown">{categoryLinks}</div>}
            </div>
            <button onClick={() => open('custom')}>Custom Orders</button>
            <a className={section === 'about' ? 'active' : ''} href="#about">
              About Us
            </a>
          </nav>
          <div className="tools">
            <button className="icon" aria-label="Search" onClick={() => open('search')}>
              <Search />
            </button>
            <button className="icon" aria-label="Wishlist" onClick={() => open('wishlist')}>
              <Heart />
              {!!saved.length && <i>{saved.length}</i>}
            </button>
            <button className="icon" aria-label="Shopping bag" onClick={() => open('bag')}>
              <ShoppingBag />
              <i>{count}</i>
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="hero">
          <div className="wrap stage">
            <div className="lead">
              <div className="kicker">
                <span className="rule" /> 3D printing studio
              </div>
              <h1>
                <BlurText text="Your ideas," /> <br />
                <em style={{ color: finish.tip }}>
                  <BlurText text="in 3D." delay={180} />
                </em>
              </h1>
              <p>
                Choose a piece from our collection or bring us a sketch. We’ll print it layer by layer.
              </p>
              <div className="cta">
                <button className="pill primary" onClick={() => browse()}>
                  Shop collection <ArrowRight size={20} />
                </button>
                <button className="pill outline" onClick={() => open('custom')}>
                  Custom order <ArrowUpRight size={18} />
                </button>
              </div>
              <div className="filaments" role="group" aria-label="Vase finish">
                {filaments.map((f) => (
                  <button
                    key={f.name}
                    aria-label={f.name}
                    title={f.name}
                    aria-pressed={finish === f}
                    onClick={() => setFinish(f)}
                  >
                    <span
                      style={{ background: 'linear-gradient(145deg,' + f.tip + ',' + f.base + ')' }}
                    />
                  </button>
                ))}
                <span aria-live="polite">
                  Vase finish <b>{finish.name}</b>
                </span>
              </div>
              <a className="scroll-cue micro" href="#process">
                <ArrowDown size={16} /> Explore the process
              </a>
            </div>
            <StudioView finish={finish} hidden={!!panel} />
          </div>
        </div>
        <PrintStory finish={finish} />
        <section id="categories" className="wrap categories">
          <div className="section-title">
            <h2>Shop by category</h2>
            <button className="browse-link" onClick={() => browse()}>
              View all products <ArrowRight size={18} />
            </button>
          </div>
          <div className="tiles">
            {groups.map((name) => {
              const { label, tone, art } = category(name)
              const count = products.filter((p) => p.category === name).length
              return (
                <button className={'tile ' + tone} key={name} onClick={() => browse(name)}>
                  <div className="tile-text">
                    <span>{label}</span>
                    <small>
                      {count} {count === 1 ? 'product' : 'products'}
                    </small>
                  </div>
                  <div className="arrow">
                    <ArrowUpRight size={19} />
                  </div>
                  <img src={'/' + art + '.webp'} alt="" />
                </button>
              )
            })}
          </div>
        </section>
        <section id="products" className="wrap products">
          <div className="section-title">
            <h2>{category(group).label}</h2>
            <select aria-label="Sort products" value={sort} onChange={(e) => sortBy(e.target.value)}>
              <option>Featured</option>
              <option value="Low">Price: low to high</option>
              <option value="High">Price: high to low</option>
              <option value="Name">Name A–Z</option>
            </select>
          </div>
          <p className="collection-note">
            Explore each design in 3D. Sample renders show the shape and colour options. Actual prints
            may vary.
          </p>
          <div className="filters">
            {[all, ...groups].map((g) => (
              <button
                aria-pressed={group === g}
                key={g}
                onClick={() => {
                  filter(g)
                  show(12)
                }}
              >
                {g === all ? 'All' : category(g).label}
              </button>
            ))}
          </div>
          <div className="cards">
            {visible.slice(0, limit).map((p) => (
              <article key={p.id}>
                <button aria-label={'View ' + p.name} className="card" onClick={() => view(p)}>
                  <div className="preview">
                    <Picture p={p} />
                  </div>
                  <div className="card-detail">
                    <span>{category(p.category).label}</span>
                    <h3>{p.name}</h3>
                    <b>{money(p.price)}</b>
                    {p.stock === 0 && <small>Sold out</small>}
                  </div>
                </button>
                {action(p)}
                <button
                  className="icon add"
                  aria-label={'Choose options for ' + p.name}
                  onClick={() => view(p)}
                >
                  <ShoppingBag size={18} />
                </button>
              </article>
            ))}
          </div>
          {!visible.length && <p>New prints are on the way. Contact us for a custom design.</p>}
          {visible.length > limit && (
            <button className="pill outline more" onClick={() => show(limit + 12)}>
              Show more <ChevronDown size={16} />
            </button>
          )}
        </section>
        <section id="about">
          <div className="wrap about">
            <div>
              <div className="eyebrow">About IMBUE</div>
              <h2>Shape your ideas.</h2>
            </div>
            <div>
              <p>
                We’re a 3D printing studio making colourful objects for everyday life. Pick a design,
                tell us your preferred colours and add a personal touch. We also take custom designs and
                bulk orders.
              </p>
              <button className="browse-link" onClick={() => open('custom')}>
                Discuss a custom print <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </section>
        <section className="wrap faq">
          <h2>Ordering with IMBUE</h2>
          {[
            [
              'How do I order?',
              'Choose your products and select Checkout via WhatsApp. Review the message and tap Send. We’ll confirm availability, shipping and payment with you directly.',
            ],
            [
              'Can I choose a different colour?',
              'Yes. Add a colour preference and any other customisation notes on the product page. We’ll confirm the details before printing.',
            ],
            [
              'What about delivery costs?',
              'Packing and delivery are extra. Share your delivery PIN code with us on WhatsApp for a quote.',
            ],
          ].map(([title, copy]) => (
            <details key={title}>
              <summary>
                {title}
                <span>+</span>
              </summary>
              <p>{copy}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        <div className="wrap foot">
          <Brand />
          <div>
            <b>Shop</b>
            <button onClick={() => browse()}>All products</button>
            <button onClick={() => open('custom')}>Custom orders</button>
            <a href="#about">About us</a>
          </div>
          <div>
            <b>Get in touch</b>
            <a href={'https://wa.me/' + phone} target="_blank" rel="noreferrer">
              +91 93448 98682
            </a>
            <a href={'https://wa.me/c/' + phone} target="_blank" rel="noreferrer">
              WhatsApp catalogue
            </a>
          </div>
          <div>
            <b>Follow us</b>
            {socials.map(([name, url]) => (
              <a href={url} key={name} target="_blank" rel="noreferrer">
                {name} <ArrowUpRight size={12} />
              </a>
            ))}
          </div>
        </div>
        <div className="wrap legal">
          <span>© {new Date().getFullYear()} IMBUE Creations</span>
          <a href="/admin">Admin sign in</a>
        </div>
      </footer>
      <a
        className="chat"
        aria-label="Chat on WhatsApp"
        href={whatsapp('Hi IMBUE! I’d like to know more about your 3D prints.')}
        target="_blank"
        rel="noreferrer"
      >
        <WhatsApp size={33} />
      </a>
      {panel && (
        <Modal
          label={panel === 'product' && product ? product.name : panel}
          key={panel}
          close={close}
          style={panel === 'product' ? 'wide' : panel === 'custom' ? '' : 'drawer'}
        >
          {panel === 'menu' && (
            <div className="sheet mobile-menu">
              <Brand />
              <a href="#home" onClick={close}>
                Home
              </a>
              <b>Shop</b>
              {categoryLinks}
              <button onClick={() => open('custom')}>Custom orders</button>
              <a href="#about" onClick={close}>
                About us
              </a>
            </div>
          )}
          {panel === 'custom' && <CustomOrder />}
          {panel === 'product' && product && (
            <ProductView
              p={product}
              existing={items[edit]}
              available={available(product, edit)}
              add={add}
              saved={saved.includes(product.id)}
              save={() => save(product.id)}
            />
          )}
          {(panel === 'search' || panel === 'wishlist') && (
            <div className="sheet">
              <h2>{panel === 'search' ? 'Search' : 'Wishlist'}</h2>
              {panel === 'search' && (
                <input
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Search products or categories…"
                  aria-label="Search products"
                />
              )}
              {!results.length && (
                <div className="empty">
                  {panel === 'search'
                    ? 'No matches. Try another name or category.'
                    : 'Save your favourites by tapping the heart on a product.'}
                  <button className="pill primary" onClick={() => browse()}>
                    Shop collection <ArrowRight size={18} />
                  </button>
                </div>
              )}
              {results.map((p) => (
                <div className="result" key={p.id}>
                  <button onClick={() => view(p)}>
                    <div className="thumb">
                      <Picture p={p} />
                    </div>
                    <div>
                      {p.name}
                      <small>{money(p.price)}</small>
                    </div>
                  </button>
                  {action(p)}
                </div>
              ))}
            </div>
          )}
          {panel === 'bag' && (
            <div className="sheet bag">
              <h2>Shopping bag ({count})</h2>
              {notice && <p>{notice}</p>}
              {!items.length ? (
                <div className="empty">
                  <ShoppingBag size={35} />
                  Your bag is empty.
                  <button className="pill primary" onClick={() => browse()}>
                    Shop collection <ArrowRight size={18} />
                  </button>
                </div>
              ) : (
                <>
                  {items.map((r, i) => (
                    <div className="line" key={i}>
                      <button
                        aria-label={'Edit ' + r.product.name}
                        className="thumb"
                        onClick={() => view(r.product, i)}
                      >
                        <Picture p={r.product} />
                      </button>
                      <div className="item">
                        <button onClick={() => view(r.product, i)}>{r.product.name}</button>
                        <small>{[r.colour, r.notes].filter(Boolean).join(' · ')}</small>
                        <Counter
                          value={r.qty}
                          max={available(r.product, i)}
                          set={(qty) =>
                            setLines(lines.map((l, index) => (i === index ? { ...l, qty } : l)))
                          }
                        />
                      </div>
                      <div className="remove">
                        {money(r.product.price * r.qty)}
                        <button
                          aria-label={'Remove ' + r.product.name}
                          onClick={() => setLines(lines.filter((_, index) => index !== i))}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="total">
                    <b>Subtotal</b>
                    <b>{money(subtotal(items))}</b>
                  </div>
                  <p>
                    Packing and delivery are extra. Review and send your order in WhatsApp to confirm the
                    final price.
                  </p>
                  <a className="pill whatsapp" href={order(items)} target="_blank" rel="noreferrer">
                    <WhatsApp />
                    Checkout via WhatsApp
                  </a>
                  <button className="continue" onClick={close}>
                    Continue shopping
                  </button>
                </>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
