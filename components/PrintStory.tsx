'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowRight, MoveHorizontal } from 'lucide-react'
import type { Filament } from '@/lib/filaments'
import type { printScene } from '@/lib/print-scene'

const stages = [
  {
    layer: 1,
    name: 'Base',
    title: 'First contact',
    detail: 'A thin line of warm filament holds the first layer to the print bed.',
  },
  {
    layer: 32,
    name: 'Body',
    title: 'Taking shape',
    detail: 'Each pass reaches a little further out, building the curve of the vase.',
  },
  {
    layer: 84,
    name: 'Twist',
    title: 'The spiral',
    detail: 'Forty ribs turn as the walls rise. The changing angle catches the light.',
  },
  {
    layer: 146,
    name: 'Rim',
    title: 'The final pass',
    detail: 'The neck flares open. The nozzle lifts away, leaving a fine rippled edge.',
  },
]
const limit = 160
const clamp = (x: number) => Math.min(Math.max(0, x), 1)

export default function PrintStory({ finish }: { finish: Filament }) {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof printScene> | null>(null)
  const [live, setLive] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [manual, setManual] = useState(false)
  const [value, setValue] = useState(1)
  const [dive, setDive] = useState(0)
  const [angle, turn] = useState(0)
  const [peek, hover] = useState<number | null>(null)
  const layer = peek ?? value
  const phase = stages.findLastIndex((s) => s.layer <= layer)
  useEffect(() => {
    let alive = true,
      loading = false,
      frame = 0
    const area = track.current!,
      frameEl = stage.current!,
      el = canvas.current!
    const media = matchMedia('(prefers-reduced-motion: reduce), (max-height: 590px)')
    const reduced = () => {
      setManual(media.matches)
      if (media.matches) {
        setValue(110)
        setDive(0)
      }
    }
    reduced()
    const fail = () => {
      if (alive) {
        setFallback(true)
        setLive(false)
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading || (media.matches && entry.intersectionRatio < 0.25)) return
        loading = true
        import('@/lib/print-scene')
          .then(({ printScene }) => {
            if (!alive) return
            engine.current = printScene(el)
            setLive(true)
          })
          .catch(fail)
      },
      { threshold: [0, 0.25] },
    )
    observer.observe(frameEl)
    const sync = () => {
      frame = 0
      if (media.matches || area.classList.contains('flat')) return
      const rect = area.getBoundingClientRect()
      const pin = parseFloat(getComputedStyle(frameEl).top) || 0
      const progress = clamp((pin - rect.top) / Math.max(1, rect.height - frameEl.offsetHeight))
      setValue(1 + Math.round(159 * clamp(progress / 0.79)))
      setDive(clamp((progress - 0.82) / 0.18))
      hover(null)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    const size = new ResizeObserver(schedule)
    size.observe(frameEl)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', reduced)
    el.addEventListener('webglcontextlost', fail)
    schedule()
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', reduced)
      el.removeEventListener('webglcontextlost', fail)
      engine.current?.dispose()
      engine.current = null
    }
  }, [])
  useEffect(() => {
    if (!live) return
    const draw = () => engine.current?.render(layer, peek === null ? dive : 0, angle, finish)
    draw()
    const size = new ResizeObserver(draw)
    size.observe(canvas.current!)
    return () => size.disconnect()
  }, [live, layer, dive, angle, peek, finish])
  function jump(to: number) {
    hover(null)
    setValue(to)
    setDive(0)
    if (manual || fallback) return
    const box = track.current!,
      panel = stage.current!
    const top =
      window.scrollY + box.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).top)
    window.scrollTo({
      top: top + ((box.offsetHeight - panel.offsetHeight) * 0.79 * (to - 1)) / 159,
      behavior: 'instant',
    })
  }
  const fade = peek === null ? clamp((dive - 0.5) * 2) : 0
  return (
    <section
      id="process"
      ref={track}
      className={'process' + (fallback ? ' flat' : '')}
      aria-label="How a vase is printed"
    >
      <div className="process-pin" ref={stage}>
        <div className="wrap process-inner">
          <div className="process-copy">
            <div className="micro">
              <span className="rule" /> Print study · {finish.name}
            </div>
            <div className="chapter-window">
              <div className="chapters" style={{ transform: 'translateX(-' + phase * 100 + '%)' }}>
                {stages.map((s, i) => (
                  <div key={s.name} aria-hidden={phase !== i}>
                    <h2>{s.title}</h2>
                    <p>{s.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="process-model">
            {fallback && (
              <img
                style={{ filter: finish.grade }}
                src="/print.webp"
                alt="Ribbed spiral vase on the print bed"
                loading="lazy"
              />
            )}
            <canvas
              ref={canvas}
              role="img"
              aria-label={'3D spiral vase at layer ' + layer + ' of 160'}
              style={{ visibility: live ? 'visible' : 'hidden' }}
              onPointerMove={(e) => {
                if (!live || manual || e.pointerType !== 'mouse') return
                const rect = e.currentTarget.getBoundingClientRect()
                turn(((e.clientX - rect.left) / rect.width - 0.5) * 0.68)
              }}
              onPointerLeave={() => turn(0)}
            />
          </div>
          <div className="process-console">
            {!fallback && (
              <>
                <div className="layer-count">
                  <span>
                    Layer <strong>{String(layer).padStart(3, '0')}</strong> / 160
                  </span>
                  <span className="scrub-hint">
                    <MoveHorizontal size={14} /> {manual ? 'Drag' : 'Scroll or drag'} to print
                  </span>
                </div>
                <input
                  aria-label="Print layer"
                  type="range"
                  min="1"
                  max={limit}
                  value={layer}
                  onChange={(e) => jump(+e.target.value)}
                  style={{ backgroundSize: (100 * (layer - 1)) / 159 + '% 2px, 100% 2px' }}
                />
              </>
            )}
            <div className="phase-buttons" onMouseLeave={() => hover(null)}>
              {stages.map(({ name, layer: at }, i) => (
                <button
                  key={name}
                  aria-pressed={phase === i}
                  onClick={() => jump(i === 3 ? 160 : at)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') hover(i === 3 ? 160 : at)
                  }}
                  onPointerLeave={() => hover(null)}
                  onBlur={() => hover(null)}
                >
                  <span>0{i + 1}</span> {name}
                </button>
              ))}
            </div>
          </div>
          <a className="skip-filament" href="#categories">
            {fade > 0.6 ? 'Shop the collection' : 'Skip to shop'}{' '}
            {fade > 0.6 ? <ArrowRight size={18} /> : <ArrowDownRight size={18} />}
          </a>
        </div>
      </div>
    </section>
  )
}
