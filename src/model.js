import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const pi = Math.PI,
  { sin, cos } = Math
export const tau = pi * 2
let seed = 12349
export const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const pick = (a) => a[Math.floor(a.length * random())]
export const group = (p, x = 0, y = 0, z = 0, r = 0) => {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = r
  p.add(g)
  return g
}
const base = new T.MeshStandardMaterial({ roughness: 0.76 })
const geometries = new Map()
function geometry(id, build) {
  if (!geometries.has(id)) geometries.set(id, build())
  return geometries.get(id)
}
const mats = new Map()
export function material(color) {
  if (color.isMaterial) return color
  if (!mats.has(color)) {
    const m = base.clone()
    m.color.set(color)
    mats.set(color, m)
  }
  return mats.get(color)
}
export const glow = (color, strength = 1) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength })
export function mesh(p, g, c, x, y, z) {
  const m = new T.Mesh(g, material(c))
  p.add(m)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
export function box(p, x, y, z, w, h, d, c, r = 0) {
  const radius = Math.min(r, w * 0.49, h * 0.49, d * 0.49)
  const g = radius
    ? geometry(
        [w, h, d, radius].join(),
        () => new RoundedBoxGeometry(w, h, d, radius > 0.058 ? 3 : 1, radius),
      )
    : geometry('box', () => new T.BoxGeometry())
  const m = mesh(p, g, c, x, y, z)
  if (!radius) m.scale.set(w, h, d)
  return m
}
export function ball(p, x, y, z, w, h, d, c, n = 12) {
  const m = mesh(
    p,
    geometry('s' + n, () => new T.SphereGeometry(1, n, Math.max(6, (n * 0.64) | 0))),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function cylinder(p, x, y, z, r, h, c, r2 = r, n = 24) {
  const ratio = r2 / r
  const m = mesh(
    p,
    geometry('c' + ratio + '/' + n, () => new T.CylinderGeometry(ratio, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(r, h, r)
  return m
}
export function ring(p, x, y, z, r, t, c) {
  const m = mesh(
    p,
    geometry('r' + r + '/' + t, () => new T.TorusGeometry(r, t, 8, 32)),
    c,
    x,
    y,
    z,
  )
  m.rotation.x = pi / 2
  return m
}
export function rod(p, start, end, r, c) {
  const a = new T.Vector3(...start),
    b = new T.Vector3(...end)
  const mid = a.clone().lerp(b, 0.5)
  const m = cylinder(p, mid.x, mid.y, mid.z, r, b.distanceTo(a), c, r, 9)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
export function canvasTex(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
let shadowMat
export function contact(p, x, y, z, w, d, strength = 0.64) {
  if (!shadowMat) {
    const map = canvasTex(128, 128, (ctx) => {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, 'rgba(39,16,6,1)')
      grad.addColorStop(0.48, 'rgba(47,19,3,.51)')
      grad.addColorStop(1, 'rgba(42,19,4,0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 128, 128)
    })
    shadowMat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  }
  const m = shadowMat.clone()
  m.opacity = strength
  const shadow = mesh(
    p,
    geometry('plane', () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z,
  )
  shadow.scale.set(w, d, 1)
  shadow.rotation.x = -pi / 2
  shadow.castShadow = false
  shadow.receiveShadow = false
  return shadow
}
let grain
export function wood(c) {
  const key = 'wood' + c
  if (!mats.has(key)) {
    grain ??= canvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f7f2eb'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 1350; i++) {
        const y = random() * h,
          x = random() * w
        ctx.strokeStyle = 'rgba(81,34,9,' + random() * 0.14 + ')'
        ctx.lineWidth = random() * 1.6 + 0.25
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.bezierCurveTo(x + 80, y + 3, x + 140, y - 5, x + random() * 400 + 40, y + 1)
        ctx.stroke()
      }
    })
    const m = new T.MeshStandardMaterial({ map: grain, color: c, roughness: 0.64 })
    m.userData.timber = true
    mats.set(key, m)
  }
  return mats.get(key)
}
let cloth
export function weave(c) {
  const key = 'cloth' + c
  if (!mats.has(key)) {
    cloth ??= canvasTex(256, 256, (ctx, w, h) => {
      const data = ctx.createImageData(w, h)
      for (let i = 0; i < data.data.length; i += 4) {
        const v = 220 + random() * 35 + sin((i / 4) * 3) * 9
        data.data.set([v, v, v, 255], i)
      }
      ctx.putImageData(data, 0, 0)
    })
    const m = new T.MeshStandardMaterial({ map: cloth, color: c, roughness: 0.97 })
    m.userData.cloth = true
    mats.set(key, m)
  }
  return mats.get(key)
}
// Bake rigid furniture into a few vertex-coloured batches. Movable objects and
// luminous surfaces stay separate so their state can still change independently.
const batches = new Map()
export function batch(root, shadows = true) {
  const groups = new Map(),
    remove = []
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  root.traverse((m) => {
    if (!m.isMesh || m.material.transparent || m.material.emissive?.getHex() || m.material.userData.live)
      return
    const mat = m.material
    if (mat.map && !mat.userData.timber && !mat.userData.cloth) return
    const key = mat.userData.timber ? 'oak' : mat.userData.cloth ? 'weave' : 'base'
    if (!groups.has(key)) groups.set(key, [])
    if (!batches.has(key)) {
      const out = mat.clone()
      out.color.set(0xffffff)
      out.vertexColors = true
      batches.set(key, out)
    }
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(inv.clone().multiply(m.matrixWorld))
    const pos = geo.getAttribute('position'),
      c = mat.color
    const colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const f = 0.82 + 0.18 * Math.min(1, Math.max(0, pos.getY(i) / 1.5))
      colors.set([c.r * f, c.g * f, c.b * f], i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    groups.get(key).push(geo)
    remove.push(m)
  })
  for (const m of remove) m.removeFromParent()
  for (const [key, geos] of groups) {
    const geo = mergeGeometries(geos)
    const obj = mesh(root, geo, batches.get(key), 0, 0, 0)
    obj.castShadow = shadows
    for (const g of geos) g.dispose()
  }
  return root
}
export function mug(g, x, y, z, c = 0x71988c) {
  cylinder(g, x, y + 0.088, z, 0.077, 0.172, c, 0.085)
  ring(g, x, y + 0.178, z, 0.082, 0.006, 0xffe8b8)
  cylinder(g, x, y + 0.179, z, 0.074, 0.003, 0x53301b)
  ring(g, x + 0.092, y + 0.098, z, 0.052, 0.012, c).rotation.x = 0
}
export function pages(g, x, y, z, c, angle = 0) {
  const p = group(g, x, y, z, angle)
  box(p, 0, 0.025, 0, 0.223, 0.038, 0.301, 0xffe8be)
  for (const h of [0.004, 0.047]) box(p, 0, h, 0, 0.235, 0.009, 0.31, c)
  box(p, -0.114, 0.025, 0, 0.015, 0.05, 0.31, c)
  box(p, 0, 0.052, -0.037, 0.117, 0.002, 0.057, 0xecc483)
  return p
}
