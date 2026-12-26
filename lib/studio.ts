import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export const parts = ['fluted', 'jumbo', 'plant', 'charm'] as const
const finishes = ['009eac', 'ff6745', 'a789fa', 'ffb70f']
type Options = { pause: boolean; model: number; colour: string; zoom: number }
export type Studio = { set: (next: Options) => void; dispose: () => void }

function contactMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [n, v] of [
    [0, 0.64],
    [0.45, 0.48],
    [0.68, 0.23],
    [0.88, 0.05],
    [1, 0],
  ]) {
    grad.addColorStop(n, 'rgba(31,51,78,' + v + ')')
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export async function startStudio(
  canvas: HTMLCanvasElement,
  initial: Options,
  onLost: () => void,
): Promise<Studio> {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) throw Error('WebGL unavailable')
  const { scene: models } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('/studio.glb')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  const viewer = initial.model >= 0
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4.1, 4.1, 2.7, -2.7, 0.1, 55)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const key = new T.DirectionalLight(0xfff3ea, 2.18)
  key.position.set(-4, 7, 4)
  const rim = new T.DirectionalLight(0xe3f9ff, 2.6)
  rim.position.set(3, 4, -5)
  const fill = new T.DirectionalLight(0xcfe4ff, 0.9)
  fill.position.set(4, 2, 4)
  scene.add(models, key, rim, fill, new T.HemisphereLight(0xfffbff, 0xe0eaff, 1.62))
  const groups = parts.map((n) => models.getObjectByName(n)!)
  const original = groups.map((g) => g.position.clone())
  const tones: T.MeshStandardMaterial[] = []
  const materials = new Set<T.MeshStandardMaterial>()
  const metal = new T.MeshMatcapMaterial()
  const shine = document.createElement('canvas')
  shine.width = shine.height = 128
  const ctx = shine.getContext('2d')!,
    sky = ctx.createLinearGradient(32, 0, 72, 128)
  ;['#4c627d', '#fff', '#bedafd', '#fff', '#3d516d', '#c2dfff', '#fff', '#456184', '#deeaff'].forEach(
    (c, i) => sky.addColorStop(i / 8, c),
  )
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 128, 128)
  metal.matcap = new T.CanvasTexture(shine)
  metal.matcap.colorSpace = T.SRGBColorSpace
  metal.toneMapped = false
  models.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    const m = node.material as T.MeshStandardMaterial
    materials.add(m)
    if (m.metalness > 0.6) {
      node.material = metal
      return
    }
    const idx = finishes.indexOf(m.name)
    if (idx < 0) return
    tones[idx] = m
    m.roughness = 0.45
    // Fine filament ridges fade out once the grooves are smaller than a pixel.
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float layerY;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
     layerY = position.y * length(modelMatrix[1].xyz);
     #include <project_vertex>`,
        )
      shader.fragmentShader =
        'varying float layerY;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
     #include <color_fragment>
     float layer = layerY * 46.0;
     diffuseColor.rgb *= 1.0 + 0.085 * cos(layer * 6.28318) * (1.0-smoothstep(0.21,0.62, fwidth(layer)));`,
        )
    }
  })
  const texture = contactMap(),
    plane = new T.PlaneGeometry(1, 1)
  const shadows = groups.map((group, i) => {
    const mat = new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const blob = new T.Mesh(plane, mat)
    blob.rotation.x = -Math.PI / 2
    const size = [
      [3.68, 3.25],
      [3.05, 3.56],
      [3.26, 2.94],
      [2.3, 2.1],
    ][i]
    blob.scale.set(size[0], size[1], 1)
    scene.add(blob)
    return blob
  })
  // Keep contact shadows attached to each printed foot as the scene turns.
  const contacts = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.86,
  })
  function contact(i: number, x: number, z: number, radius: number) {
    const spot = new T.Mesh(plane, contacts)
    spot.rotation.x = -Math.PI / 2
    spot.position.set(x, -0.004, z)
    spot.scale.setScalar(2 * radius)
    groups[i].add(spot)
  }
  for (const x of [-0.37, 0.37]) for (const z of [0.28, -0.64]) contact(1, x, z, 0.39)
  contact(0, 0, 0, 1.28)
  contact(2, 0, 0, 1.04)
  let state = initial,
    running = true,
    visible = true,
    frame = 0,
    time = 0,
    previous = 0
  let yaw = 0,
    pitch = 0,
    turn = 0,
    tilt = 0,
    grab: number | null = null,
    px = 0,
    py = 0
  let w = 0,
    h = 0,
    dirty = true,
    zoom = 1,
    still = false
  function configure() {
    groups.forEach((group, i) => {
      const on = !viewer || i === state.model
      group.visible = shadows[i].visible = on
      if (!on) return
      tones[i].color.set(state.colour || '#' + finishes[i])
      if (viewer) group.position.set(0, 0, 0)
    })
    dirty = true
  }
  function render(now: number) {
    frame = 0
    if (!running || !visible || document.hidden || !w || !h) return
    const dt = Math.max(0, Math.min(0.07, (now - previous) / 1000))
    const animating = !state.pause && grab === null
    if (!dirty && dt < 1 / 32) {
      schedule()
      return
    }
    previous = now
    if (animating) time += dt
    const damp = 1 - Math.exp(-13 * dt)
    yaw += (turn - yaw) * damp
    pitch += (tilt - pitch) * damp
    zoom += (state.zoom - zoom) * damp
    const [vase, elephant, plant, star] = groups
    const sin = Math.sin
    let extent = 5.4,
      center = 1.685,
      angle = 0.274 + pitch
    if (viewer) {
      extent = [4.46, 3.55, 4.12, 4.16][state.model] / zoom
      center = [1.86, 1.1, 1.51, 1.59][state.model]
      angle = 0.25 + pitch
      const g = groups[state.model]
      g.rotation.set(0, yaw + time * 0.43 - 0.46, 0, 'YXZ')
      if (g === star) {
        g.rotation.x = Math.PI / 2
        g.position.y = 0.91
      }
    } else {
      vase.rotation.y = -time * 0.22
      plant.rotation.y = 0.13 * sin(time * 0.63)
      elephant.rotation.y = -0.635 + 0.225 * sin(time * 0.92)
      star.rotation.order = 'YXZ'
      star.rotation.y = 0.404 + 0.105 * sin(time * 0.9)
      // Rock the charm around its front edge, leaving the keyring above the floor.
      star.rotation.x = 0.13 * (1 - Math.cos(time * 1.28))
      star.position.y = 0.124 + 0.78 * Math.sin(star.rotation.x)
      models.rotation.y = yaw + 0.098 * sin(time * 0.59)
    }
    groups.forEach((group, i) => {
      const s = shadows[i]
      if (!s.visible) return
      s.position.copy(viewer ? group.position : original[i]).applyAxisAngle(camera.up, models.rotation.y)
      s.position.y = -0.008
      s.position.x += 0.07
      s.position.z -= 0.035
      s.visible = groups[i].visible && angle > 0
      s.material.opacity = viewer && i === 3 ? 0.42 : i === 3 ? 0.63 : 0.69
    })
    camera.position.set(0, center + Math.sin(angle) * 14, Math.cos(angle) * 14)
    camera.lookAt(0, center, 0)
    const half = Math.max(extent / 2, viewer ? (extent * h) / (2 * w) : 0)
    camera.top = half
    camera.bottom = -half
    camera.right = (half * w) / h
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    dirty = false
    still = Math.abs(turn - yaw) + Math.abs(tilt - pitch) + Math.abs(zoom - state.zoom) < 0.001
    if (animating || !still) schedule()
  }
  function schedule() {
    if (!frame && visible && !document.hidden && running) frame = requestAnimationFrame(render)
  }
  function size() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (w && h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8, 1430 / w))
      renderer.setSize(w, h, false)
      dirty = true
      schedule()
    }
  }
  function start(e: PointerEvent) {
    if (e.button !== 0 || grab !== null) return
    grab = e.pointerId
    px = e.clientX
    py = e.clientY
    canvas.setPointerCapture(grab)
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== grab) return
    turn += ((e.clientX - px) / w) * (viewer ? 6 : 2.8)
    if (!viewer) turn = T.MathUtils.clamp(turn, -0.42, 0.42)
    if (viewer) tilt = T.MathUtils.clamp(tilt + (e.clientY - py) * 0.006, -0.38, 0.95)
    px = e.clientX
    py = e.clientY
    dirty = true
    schedule()
  }
  function end(e: PointerEvent) {
    if (e.pointerId !== grab) return
    grab = null
    if (!viewer && !state.pause) turn = 0
    schedule()
  }
  function keyboard(e: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    turn += e.key === 'ArrowLeft' ? -0.27 : 0.27
    if (!viewer) turn = T.MathUtils.clamp(turn, -0.42, 0.42)
    dirty = true
    schedule()
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    schedule()
  })
  const resize = new ResizeObserver(size)
  function lost(e: Event) {
    e.preventDefault()
    running = false
    onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('pointerdown', start)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('lostpointercapture', end)
  canvas.addEventListener('keydown', keyboard)
  document.addEventListener('visibilitychange', schedule)
  io.observe(canvas)
  resize.observe(canvas)
  configure()
  size()
  cancelAnimationFrame(frame)
  render(0)
  return {
    set(next) {
      if (state.model !== next.model) {
        turn = yaw = tilt = pitch = time = 0
      }
      state = next
      configure()
      schedule()
    },
    dispose() {
      running = false
      cancelAnimationFrame(frame)
      io.disconnect()
      resize.disconnect()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', end)
      canvas.removeEventListener('keydown', keyboard)
      document.removeEventListener('visibilitychange', schedule)
      models.traverse((n) => {
        if (n instanceof T.Mesh) n.geometry.dispose()
      })
      shadows.forEach((s) => s.material.dispose())
      texture.dispose()
      plane.dispose()
      contacts.dispose()
      metal.matcap?.dispose()
      metal.dispose()
      materials.forEach((m) => m.dispose())
      renderer.dispose()
    },
  }
}
