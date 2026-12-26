'use client'
import { useEffect, useRef, useState } from 'react'
import { Box, Check, Pause, Play, Rotate3D, ZoomIn, ZoomOut } from 'lucide-react'
import { Modal, WhatsApp } from './ShopUI'
import type { Filament } from '@/lib/filaments'
import type { Studio } from '@/lib/studio'
import { whatsapp } from '@/lib/shop'

const names = ['Vase', 'Elephant', 'Planter', 'Star charm']
const colours = ['#009eac', '#ff6745', '#a789fa', '#ffb70f', '#2861e9', '#f679a1', '#818b96']
const finishes = ['Teal', 'Coral', 'Lilac', 'Marigold', 'Blue', 'Pink', 'Pewter']

function ModelCanvas({
  pause,
  model = -1,
  colour = '',
  zoom = 1,
  failed,
  ready,
}: {
  pause: boolean
  model?: number
  colour?: string
  zoom?: number
  failed: () => void
  ready?: () => void
}) {
  const node = useRef<HTMLCanvasElement>(null)
  const setup = useRef({ pause, model, colour, zoom })
  const engine = useRef<Studio | null>(null)
  useEffect(() => {
    setup.current = { pause, model, colour, zoom }
    engine.current?.set(setup.current)
  }, [pause, model, colour, zoom])
  useEffect(() => {
    let alive = true
    async function boot() {
      try {
        const { startStudio } = await import('@/lib/studio')
        if (!node.current || !alive) return
        const api = await startStudio(node.current, setup.current, failed)
        if (!alive) {
          api.dispose()
          return
        }
        engine.current = api
        api.set(setup.current)
        ready?.()
      } catch {
        if (alive) failed()
      }
    }
    void boot()
    return () => {
      alive = false
      engine.current?.dispose()
      engine.current = null
    }
  }, [])
  return (
    <canvas
      className="live"
      ref={node}
      tabIndex={0}
      role="img"
      aria-label="Interactive studio illustration. Drag or use the arrow keys to rotate."
    />
  )
}

function PlayButton({ paused, click }: { paused: boolean; click: () => void }) {
  return (
    <button className="icon" aria-label={paused ? 'Play animation' : 'Pause animation'} onClick={click}>
      {paused ? <Play size={15} /> : <Pause size={15} />}
    </button>
  )
}

export default function StudioView({ hidden, finish }: { hidden: boolean; finish: Filament }) {
  const movie = useRef<HTMLVideoElement>(null)
  const [paused, pause] = useState(true)
  const [visible, inView] = useState(false)
  const [movieError, breakMovie] = useState(false)
  const [viewer, view] = useState(false)
  const [model, select] = useState(0)
  const [colour, paint] = useState(0)
  const [zoom, scale] = useState(1)
  const [failed, warn] = useState(false)
  const [rotating, spin] = useState(false)
  useEffect(() => {
    const el = movie.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const respectMotion = () => {
      pause(reduced.matches || !!save)
      spin(false)
    }
    respectMotion()
    let onscreen = false
    function check() {
      inView(onscreen && !document.hidden)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        onscreen = entry.isIntersecting
        check()
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    reduced.addEventListener('change', respectMotion)
    document.addEventListener('visibilitychange', check)
    return () => {
      io.disconnect()
      reduced.removeEventListener('change', respectMotion)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  useEffect(() => {
    const el = movie.current
    if (!el) return
    if (paused || !visible || hidden || viewer || movieError) {
      el.pause()
      return
    }
    let pending = true
    el.play().catch(() => {
      if (pending) pause(true)
    })
    return () => {
      pending = false
    }
  }, [paused, visible, hidden, viewer, movieError])
  function open() {
    select(0)
    paint(finish.studio)
    scale(1)
    spin(false)
    view(true)
    warn(false)
  }
  return (
    <>
      <div className="studio">
        <video
          className="print-process"
          style={{ filter: finish.grade }}
          ref={movie}
          aria-label="IMBUE printer tracing the rim of a spiral vase"
          muted
          loop
          playsInline
          preload="none"
          src={movieError ? undefined : '/print.mp4'}
          poster="/print.webp"
          onError={() => breakMovie(true)}
        />
        <div className="controls">
          <button className="explore" onClick={open}>
            <Box size={17} /> View in 3D
          </button>
          {!movieError && <PlayButton paused={paused} click={() => pause(!paused)} />}
        </div>
      </div>
      {viewer && (
        <Modal style="viewer" label="3D studio" close={() => view(false)}>
          <div className="model-preview">
            {!failed && (
              <div className="model-heading">
                <Rotate3D size={18} /> Drag to rotate
              </div>
            )}
            {failed ? (
              <p>3D preview unavailable on this device.</p>
            ) : (
              <ModelCanvas
                pause={!rotating}
                model={model}
                colour={colours[colour]}
                zoom={zoom}
                failed={() => warn(true)}
              />
            )}
            {!failed && (
              <div className="zoom-panel">
                <PlayButton paused={!rotating} click={() => spin(!rotating)} />
                <button
                  className="icon"
                  disabled={zoom <= 0.8}
                  aria-label="Zoom out"
                  onClick={() => scale(Math.max(0.8, zoom - 0.2))}
                >
                  <ZoomOut size={19} />
                </button>
                <button
                  className="icon"
                  disabled={zoom >= 1.59}
                  aria-label="Zoom in"
                  onClick={() => scale(Math.min(1.6, zoom + 0.2))}
                >
                  <ZoomIn size={19} />
                </button>
              </div>
            )}
          </div>
          <section className="choices">
            <h2>Material studio</h2>
            <p>Choose a design and preview its colour. Actual prints and finishes may vary.</p>
            <div className="filters">
              {names.slice(0, 3).map((name, i) => (
                <button
                  key={name}
                  aria-pressed={i === model}
                  onClick={() => {
                    select(i)
                    paint(i)
                    scale(1)
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <strong>Colour · {finishes[colour]}</strong>
            <div className="swatches">
              {colours.map((c, i) => (
                <button
                  key={c}
                  style={{ backgroundColor: c }}
                  aria-label={finishes[i]}
                  aria-pressed={i === colour}
                  onClick={() => paint(i)}
                >
                  {i === colour && <Check size={18} />}
                </button>
              ))}
            </div>
            <a
              className="pill whatsapp"
              target="_blank"
              rel="noreferrer"
              href={whatsapp(
                'Hi IMBUE! Can you make a custom ' +
                  names[model].toLowerCase() +
                  ' in ' +
                  finishes[colour].toLowerCase() +
                  ' like the one in your 3D studio? Please share a quote.',
              )}
            >
              <WhatsApp />
              Ask about this design
            </a>
          </section>
        </Modal>
      )}
    </>
  )
}
