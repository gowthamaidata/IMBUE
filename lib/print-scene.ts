import type { Filament } from './filaments'
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const { sin, cos, PI } = Math
const tau = 2 * PI
const bands = 160
const steps = 320
// Same fluted silhouette as the Cycles macro in artwork/print.py.
function radius(u: number, theta: number) {
  return (
    1.024 +
    0.331 * sin(1.84 * PI * u + 0.36) +
    0.06 * u +
    0.091 * (0.5 + 0.5 * cos(40 * (theta - u * 1.58))) ** 0.56
  )
}
function surface() {
  const pos: number[] = [],
    idx: number[] = [],
    uv: number[] = []
  for (let i = 0; i <= bands; i++) {
    const u = i / bands
    for (let j = 0; j < steps; j++) {
      const t = (tau * j) / steps,
        r = radius(u, t)
      pos.push(cos(t) * r, 2.74 * u, -sin(t) * r)
      uv.push(j / steps, u)
      const a = i * steps + j,
        b = i * steps + ((j + 1) % steps)
      if (i) idx.push(a - steps, b - steps, a, b - steps, b, a)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(pos.length), 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function printScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) throw Error('WebGL unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.03, 50)
  const env = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer)
  const reflections = gen.fromScene(env, 0.04, 0.1, 100, { size: 64 })
  env.dispose()
  gen.dispose()
  scene.environment = reflections.texture
  scene.environmentIntensity = 0.45
  const light = (color: number, intensity: number, x: number, y: number, z: number) => {
    const l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z)
    scene.add(l)
  }
  light(0xffebcb, 2.7, -3, 4, 4)
  light(0x80dfff, 4.6, 2, 3, -4)
  light(0xbceafa, 1.15, 3, 0, 2)
  const shell = surface()
  // One rounded extrusion profile per simulated layer, mipmapped for distant views.
  const profile = new Uint8Array(16)
  for (let i = 0; i < profile.length; i++)
    profile[i] = Math.round(127 * (1 - cos((tau * i) / profile.length)))
  const grooves = new T.DataTexture(profile, 1, 16, T.RedFormat)
  grooves.wrapT = T.RepeatWrapping
  grooves.repeat.y = bands
  grooves.generateMipmaps = true
  grooves.minFilter = T.LinearMipmapLinearFilter
  grooves.magFilter = T.LinearFilter
  grooves.needsUpdate = true
  const silk = new T.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: grooves,
    bumpScale: 0.0018,
    roughness: 0.37,
    metalness: 0.21,
  })
  let previous: Filament | undefined
  const inside = new T.MeshStandardMaterial({ side: T.BackSide, color: 0x033751, roughness: 0.7 })
  scene.add(new T.Mesh(shell, silk), new T.Mesh(shell, inside))
  const edge = new T.BufferGeometry()
  const rim = new T.BufferAttribute(new Float32Array(steps * 3), 3)
  edge.setAttribute('position', rim)
  const seam = new T.LineLoop(edge, new T.LineBasicMaterial({ color: 0x9cfff2 }))
  seam.frustumCulled = false
  scene.add(seam)
  const brass = new T.MeshStandardMaterial({ color: 0xffb453, metalness: 0.74, roughness: 0.23 })
  const steel = new T.MeshStandardMaterial({ color: 0x77899f, metalness: 0.84, roughness: 0.21 })
  const black = new T.MeshStandardMaterial({ color: 0x102134, metalness: 0.55, roughness: 0.4 })
  const head = new T.Group()
  scene.add(head)
  function cylinder(
    group: T.Object3D,
    top: number,
    base: number,
    h: number,
    y: number,
    mat: T.Material,
    n = 64,
  ) {
    const m = new T.Mesh(new T.CylinderGeometry(top, base, h, n), mat)
    m.position.y = y
    group.add(m)
    return m
  }
  cylinder(head, 0.11, 0.017, 0.17, 0.085, brass)
  cylinder(head, 0.15, 0.15, 0.11, 0.225, brass, 6)
  cylinder(head, 0.158, 0.158, 0.23, 0.385, black)
  for (let i = 0; i < 5; i++) cylinder(head, 0.2, 0.2, 0.026, 0.44 + 0.051 * i, steel)
  cylinder(head, 0.32, 0.29, 0.77, 1.05, black)
  cylinder(head, 0.325, 0.325, 0.018, 0.84, new T.MeshBasicMaterial({ color: 0x7eeaff }))
  cylinder(head, 0.15, 0.15, 2, 2.42, steel)
  const contact = new T.PointLight(0xffba5c, 0.44, 0.55)
  contact.position.set(0, 0.095, 0)
  head.add(contact)
  cylinder(scene, 1.92, 1.93, 0.095, -0.051, black, 144)
  cylinder(scene, 1.915, 1.915, 0.024, -0.11, steel, 144)
  cylinder(scene, 1.9, 1.83, 0.12, -0.18, black, 144)
  const floor = new T.MeshStandardMaterial({ color: 0x075698, metalness: 0.28, roughness: 0.58 })
  cylinder(scene, 1.15, 1.15, 0.01, 0.002, floor, 160)
  // Bevel the five ribbons of public/mark.svg into the floor of the vase.
  // The camera reads the mark from above as it passes through the neck.
  const ribbons = [
    [
      [2, 15],
      [32, 1],
      [42, 5],
      [13, 19],
      [13, 25],
      [2, 21],
    ],
    [
      [9, 28],
      [18, 18],
      [59, 0],
      [59, 9],
      [23, 25],
      [14, 35],
    ],
    [
      [16, 38],
      [26, 27],
      [59, 12],
      [59, 21],
      [32, 33],
      [21, 47],
    ],
    [
      [22, 50],
      [34, 36],
      [55, 26],
      [49, 38],
      [32, 46],
      [20, 60],
    ],
    [
      [22, 63],
      [34, 49],
      [48, 41],
      [38, 57],
      [25, 69],
      [10, 77],
      [2, 74],
    ],
    [
      [2, 74],
      [14, 68],
      [29, 71],
      [39, 59],
      [45, 67],
      [59, 74],
      [59, 84],
      [31, 99],
      [2, 84],
    ],
  ]
  const mark = new T.Group()
  scene.add(mark)
  ribbons.forEach((path, i) => {
    const outline = new T.Shape(path.map(([x, y]) => new T.Vector2((x - 30) * 0.008, (49 - y) * 0.008)))
    const geometry = new T.ExtrudeGeometry(outline, {
      depth: 0.021,
      bevelSize: 0.0028,
      bevelThickness: 0.003,
      bevelSegments: 3,
    })
    const mat = new T.MeshStandardMaterial({
      color: new T.Color('#6de9eb').lerp(new T.Color('#1261b8'), i / 5),
      metalness: 0.44,
      roughness: 0.32,
    })
    const part = new T.Mesh(geometry, mat)
    part.rotation.x = -PI / 2
    part.position.y = 0.02
    mark.add(part)
  })
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96,
      len = i % 8 ? 0.038 : 0.106
    const m = new T.Mesh(new T.BoxGeometry(0.009, 0.003, len), steel)
    m.position.set((1.86 - len / 2) * sin(a), 0, (1.86 - len / 2) * cos(a))
    m.rotation.y = a
    scene.add(m)
  }
  let width = 0,
    height = 0
  function render(layer: number, flight: number, offset: number, finish: Filament) {
    if (previous !== finish) {
      previous = finish
      const base = new T.Color(finish.base),
        tip = new T.Color(finish.tip)
      const colors = shell.getAttribute('color')
      for (let i = 0; i <= bands; i++) {
        const shade = base.clone().lerp(tip, (i / bands) ** 1.3)
        for (let j = 0; j < steps; j++) colors.setXYZ(i * steps + j, shade.r, shade.g, shade.b)
      }
      colors.needsUpdate = true
      inside.color.copy(base).multiplyScalar(0.55)
      seam.material.color.copy(tip)
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (w !== width || h !== height) {
      width = w
      height = h
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7, 1300 / Math.max(w, h)))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(0.328 / Math.min(1, camera.aspect)))
      camera.updateProjectionMatrix()
    }
    const u = layer / bands
    shell.setDrawRange(0, layer * steps * 6)
    floor.color.set(0x075698).lerp(new T.Color(0x010714), T.MathUtils.smoothstep(u, 0.02, 0.22))
    for (let j = 0; j < steps; j++) {
      const t = (tau * j) / steps,
        r = radius(u, t)
      rim.setXYZ(j, r * cos(t), 2.74 * u, -r * sin(t))
    }
    rim.needsUpdate = true
    // Sample a few revolutions in the time-lapse to avoid aliasing at high scroll speeds.
    const theta = tau * (3.5 * u - 0.25),
      r = radius(u, theta)
    head.position.set(
      cos(theta) * r,
      2.74 * u + 4 * T.MathUtils.smoothstep(u, 0.945, 1),
      -sin(theta) * r,
    )

    const overhead = T.MathUtils.smoothstep(flight, 0, 0.69)
    const drop = T.MathUtils.smoothstep(flight, 0.46, 1)
    const angle = (-0.56 + 1.42 * u + offset) * (1 - overhead)
    mark.visible = flight > 0.29
    mark.scale.setScalar(T.MathUtils.lerp(1.45, 1, drop))
    const orbit = (5.65 + 1.08 * u) * (1 - 0.999 * overhead)
    camera.position.set(
      orbit * sin(angle),
      3.48 + 0.3 * u + 3.7 * overhead - 5.44 * drop,
      orbit * cos(angle),
    )
    camera.lookAt(0, 0.53 + 0.82 * u, 0)
    renderer.render(scene, camera)
  }
  return {
    render,
    dispose() {
      const mats = new Set<T.Material>()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Line) {
          obj.geometry.dispose()
          mats.add(obj.material)
        }
      })
      mats.forEach((mat) => mat.dispose())
      grooves.dispose()
      reflections.dispose()
      renderer.dispose()
    },
  }
}
