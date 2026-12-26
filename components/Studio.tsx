'use client'
import { useEffect, useRef, useState } from 'react'
import { Box, Check, Pause, Play, Rotate3D, ZoomIn, ZoomOut } from 'lucide-react'
import { Modal, WhatsApp } from './ShopUI'
import type { Studio } from '@/lib/studio'
import { whatsapp } from '@/lib/shop'

const names = ['Vase', 'Elephant', 'Planter', 'Star charm']
const colours = ['#009eac', '#ff6745', '#a789fa', '#ffb70f', '#2861e9', '#f679a1']
const finishes = ['Teal', 'Coral', 'Lilac', 'Marigold', 'Blue', 'Pink']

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

export default function StudioView({ hidden }: { hidden: boolean }) {
  const [live, activate] = useState(false),
    [paused, pause] = useState(true)
  const [loaded, show] = useState(false),
    [unavailable, fail] = useState(false)
  const [viewer, view] = useState(false),
    [model, select] = useState(0)
  const [colour, paint] = useState(0),
    [zoom, scale] = useState(1)
  const [failed, warn] = useState(false),
    [rotating, spin] = useState(true)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData
    const enable = () => {
      pause(media.matches || !!saveData)
      spin(!media.matches)
    }
    enable()
    if (!saveData) activate(true)
    media.addEventListener('change', enable)
    return () => media.removeEventListener('change', enable)
  }, [])
  function open() {
    activate(true)
    view(true)
    warn(false)
  }
  return (
    <>
      <div className={'studio ' + (loaded && !unavailable ? 'is-live' : '')}>
        <img
          className="still"
          src="/studio.webp"
          alt="Illustration of a 3D-printed vase, a succulent planter, an elephant and a star charm"
          fetchPriority="high"
        />
        {live && !unavailable && (
          <ModelCanvas
            pause={paused || hidden || viewer}
            failed={() => fail(true)}
            ready={() => show(true)}
          />
        )}
        <svg className="sketch" viewBox="0 0 820 540" aria-hidden="true">
          <path
            d="M220 121C104 79 120 204 173 153C207 119 87 143 74 224C64 284 132 306 180 307"
            fill="none"
            stroke="white"
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeDasharray="9 9"
          />
          <path
            style={{ animationPlayState: paused ? 'paused' : 'running' }}
            d="M609 42q0 28-24 32 24 3 24 34 2-30 25-34-22-2-25-32M647 79q0 15-13 17 13 2 13 18 1-16 13-18-12-1-13-17M106 305q0 20-18 23 18 3 18 24 1-21 18-24-16-2-18-23"
            fill="#fff"
          />
        </svg>
        {!unavailable && (
          <div className="controls">
            <button className="explore" onClick={open}>
              <Box size={16} />
              View in 3D
            </button>
            {loaded && <PlayButton paused={paused} click={() => pause(!paused)} />}
          </div>
        )}
      </div>
      {viewer && (
        <Modal style="viewer" label="3D studio" close={() => view(false)}>
          <div className="model-preview">
            <div className="model-heading">
              <Rotate3D size={18} /> Drag to rotate
            </div>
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
          </div>
          <section className="choices">
            <h2>3D studio</h2>
            <p>Try a colour on an illustrative model. Actual prints and finishes may vary.</p>
            <div className="filters">
              {names.map((name, i) => (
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
