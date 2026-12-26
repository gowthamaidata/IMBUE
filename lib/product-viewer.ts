import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { ProductModelAsset } from './product-models'

export type Viewer = Awaited<ReturnType<typeof mountProduct>>

// Imported on demand. Draw on input and resize rather than running an idle animation loop.
export async function mountProduct(
  canvas: HTMLCanvasElement,
  asset: ProductModelAsset,
  signal: AbortSignal,
) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) throw Error('WebGL unavailable')
  const response = await fetch(asset.file, { signal })
  if (!response.ok) throw Error('Missing model')
  const { scene: model } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')
  signal.throwIfAborted()

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(31, 1, 0.01, 32)
  const bounds = new T.Box3().setFromObject(model, true)
  const center = bounds.getCenter(new T.Vector3())
  const size = bounds.getSize(new T.Vector3())
  const scale = 2 / Math.max(size.x, size.y, size.z)
  const holder = new T.Group()
  holder.add(model)
  holder.scale.setScalar(scale)
  holder.position.copy(center).multiplyScalar(-scale)
  const materials = new Set<T.Material>()
  const tints = new Map<T.MeshStandardMaterial, T.Color>()
  model.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      materials.add(m)
      if (m instanceof T.MeshStandardMaterial && m.name === asset.material) tints.set(m, m.color.clone())
    }
  })

  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98
  const pmrem = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const studio = pmrem.fromScene(room, 0.035, 0.1, 100, { size: 64 })
  scene.environment = studio.texture
  scene.environmentIntensity = 0.85
  room.dispose()
  pmrem.dispose()
  const key = new T.DirectionalLight(0xfff3e3, 1.85)
  const rim = new T.DirectionalLight(0xcceeff, 2.8)
  key.position.set(-3, 4, 5)
  rim.position.set(2, 3, -4)
  scene.add(holder, key, rim, new T.HemisphereLight(0xf8fcff, 0xe1ecff, 0.86))

  camera.position.set(1.1, asset.elevation ?? 0.53, 4.36).setLength(4.53)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.minDistance = 1.75
  orbit.maxDistance = 7.4
  orbit.rotateSpeed = 0.63
  orbit.saveState()
  function render() {
    renderer.render(scene, camera)
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, 1220 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(0.275 / Math.min(1, camera.aspect)))
    camera.updateProjectionMatrix()
    render()
  }
  function keydown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowLeft':
        orbit.rotateLeft(0.25)
        break
      case 'ArrowRight':
        orbit.rotateLeft(-0.25)
        break
      case 'ArrowUp':
        orbit.rotateUp(0.2)
        break
      case 'ArrowDown':
        orbit.rotateUp(-0.2)
        break
      case 'Home':
        orbit.reset()
        break
      case '+':
      case '=':
        orbit.dollyIn(0.8)
        break
      case '-':
        orbit.dollyOut(0.8)
        break
      default:
        return
    }
    e.preventDefault()
  }
  resize()
  orbit.addEventListener('change', render)
  canvas.addEventListener('keydown', keydown)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  return {
    reset() {
      orbit.reset()
    },
    zoomIn() {
      orbit.dollyIn(0.8)
    },
    zoomOut() {
      orbit.dollyOut(0.8)
    },
    paint(hex?: string) {
      for (const [material, base] of tints) {
        if (hex) material.color.set(hex)
        else material.color.copy(base)
      }
      render()
    },
    dispose() {
      observer.disconnect()
      canvas.removeEventListener('keydown', keydown)
      orbit.removeEventListener('change', render)
      orbit.dispose()
      studio.dispose()
      model.traverse((node) => {
        if (node instanceof T.Mesh) node.geometry.dispose()
      })
      for (const material of materials) {
        for (const value of Object.values(material)) if (value instanceof T.Texture) value.dispose()
        material.dispose()
      }
      renderer.dispose()
    },
  }
}
