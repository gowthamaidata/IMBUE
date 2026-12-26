import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Box, Check, ImageIcon, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import type { ProductModelAsset } from '@/lib/product-models'
import type { Viewer } from '@/lib/product-viewer'
import s from './ProductModel.module.css'

const colours = [
  ['Teal', '#008f96'],
  ['Blue', '#284fcd'],
  ['Coral', '#f16b4d'],
  ['Marigold', '#f4a51d'],
  ['Lilac', '#a58adc'],
] as const

export function ProductModel({
  asset,
  name,
  colour,
  choose,
  children,
}: {
  asset: ProductModelAsset
  name: string
  colour: string
  choose: (name: string) => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const selected = colours.find(([key]) => key.toLowerCase() === colour.trim().toLowerCase())

  useEffect(() => {
    const target = canvas.current
    if (!open || !target) return
    const request = new AbortController()
    const { signal } = request
    function unavailable() {
      if (!signal.aborted) setStatus('failed')
    }
    target.addEventListener('webglcontextlost', unavailable)
    async function load() {
      const { mountProduct } = await import('@/lib/product-viewer')
      if (signal.aborted || !target) return
      const api = await mountProduct(target, asset, signal)
      if (signal.aborted) {
        api.dispose()
        return
      }
      viewer.current = api
      setStatus('ready')
    }
    load().catch(unavailable)
    return () => {
      request.abort()
      target.removeEventListener('webglcontextlost', unavailable)
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [open, asset])
  useEffect(() => {
    if (status === 'ready') viewer.current?.paint(selected?.[1])
  }, [status, selected])

  return (
    <div className={'gallery ' + s.gallery}>
      {!open ? (
        children
      ) : (
        <div className={s.studio}>
          {status !== 'ready' && (
            <img className={s.poster} src={asset.poster} alt={name + ' design preview'} />
          )}
          {status !== 'failed' && (
            <canvas
              className={s.canvas}
              ref={canvas}
              role="img"
              tabIndex={0}
              aria-label={
                name +
                ' 3D model. Drag or use arrow keys to rotate, pinch or use plus and minus to zoom.'
              }
            />
          )}
          {status !== 'ready' ? (
            <div className={s.feedback} role="status">
              {status === 'failed'
                ? '3D preview unavailable. Showing the design preview.'
                : 'Loading model…'}
            </div>
          ) : (
            <>
              <div className={s.tools}>
                <button aria-label="Zoom out" onClick={() => viewer.current?.zoomOut()}>
                  <ZoomOut size={18} />
                </button>
                <button aria-label="Zoom in" onClick={() => viewer.current?.zoomIn()}>
                  <ZoomIn size={18} />
                </button>
                <button aria-label="Reset view" onClick={() => viewer.current?.reset()}>
                  <RotateCcw size={17} />
                </button>
              </div>
              <div className={s.finish}>
                <span aria-live="polite">{selected ? selected[0] : 'Choose colour'}</span>
                <div role="group" aria-label="Preview colours">
                  {colours.map(([label, hex]) => (
                    <button
                      key={label}
                      style={{ background: hex }}
                      aria-label={label}
                      title={label}
                      aria-pressed={selected?.[0] === label}
                      onClick={() => choose(selected?.[0] === label ? '' : label)}
                    >
                      {selected?.[0] === label && <Check size={16} />}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
      <button
        className={s.toggle}
        aria-pressed={open}
        onClick={() => {
          setStatus('loading')
          setOpen(!open)
        }}
      >
        {open ? (
          <>
            <ImageIcon size={17} />
            Back to image
          </>
        ) : (
          <>
            <Box size={17} />
            View in 3D
          </>
        )}
      </button>
      {open && status === 'ready' && <div className={s.hint}>Drag to rotate</div>}
    </div>
  )
}
