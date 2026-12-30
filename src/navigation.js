// World metres. +X points east, +Z points south. Room IDs also keep older saves readable.
export const centres = {
  lounge: [0, 0.6],
  kitchen: [-7.5, 0.56],
  study: [0, 6.45],
  bedroom: [-7.5, 6.45],
}
export const roomAt = ([x, z]) =>
  z > 3.55 ? (x < -3.75 ? 'bedroom' : 'study') : x < -3.75 ? 'kitchen' : 'lounge'
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
export const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const ease = (t) => t * t * (3 - 2 * t)
export const limit = [-10.72, -3.01, 3.22, 10.11]
// Clearance already accounts for Pip's head, toes and shoulder swing.
export const obstacles = [
  [-4.31, -3.56, -3.19, -2.1],
  [-4.31, 1.65, -3.19, 5.45],
  [-4.31, 9.1, -3.19, 10.65],
  [-11.25, 3.02, -8.8, 4.08],
  [-6.2, 3.02, -1.3, 4.08],
  [1.3, 3.02, 3.75, 4.08],
  // Sofa, sideboard, coffee table, palm and lamp
  [-2.43, -3.55, 2.48, -1.86],
  [-3.75, -3.55, -2.25, -1.81],
  [-1.93, -1.72, -0.22, -0.18],
  [2.26, -3.55, 3.75, -1.45],
  [2.32, 1.77, 3.75, 3.55],
  [-3.75, 2.44, -1.68, 3.55],
  // Cabinets, island, refrigerator, pantry
  [-11.25, -3.55, -4.48, -2.14],
  [-9.5, -1.8, -5.53, -0.05],
  [-11.25, -3.54, -9.98, 0.24],
  [-11.25, 1.69, -9.85, 3.55],
  [-5.59, 2.4, -3.75, 3.55],
  // Study desk, stool, shelves, chair
  [-2.43, 9.05, 2.32, 10.65],
  [-0.78, 8.1, 0.53, 9.91],
  [-3.75, 8.82, -2.1, 10.65],
  [2.55, 6.9, 3.75, 10.65],
  [1.83, 3.55, 3.75, 5.27],
  [-3.75, 3.55, -1.82, 4.57],
  // Bed, end tables, bench, wardrobe
  [-9.18, 7.72, -5.82, 10.65],
  [-10.12, 9.13, -4.86, 10.65],
  [-11.25, 3.55, -9.93, 6.29],
  [-5.74, 3.55, -3.75, 4.72],
]
export const targets = {
  sofa: [0.41, -1.55],
  table: [-0.99, 0.06],
  lamp: [2.32, -1.19],
  plant: [2.12, -1.18],
  bookshelf: [-2.59, -1.52],
  window: [2.93, 0.04],
  counter: [-7.52, 0.14],
  sink: [-8.06, -1.99],
  stove: [-5.06, -1.98],
  pantry: [-9.74, -1.32],
  desk: [1.13, 8.86],
  computer: [0.75, 8.76],
  stool: [-0.08, 7.91],
  bed: [-7.31, 7.43],
}
export function objectBase(s, t) {
  for (let j = 0; j < 20; j++) {
    if (t === 'pocket') t = 'bag'
    const item = s.items[t]
    if (!item || item.at === 'floor') return t
    t = item.at
  }
  return 'hand'
}
export const free = (p) =>
  p[0] >= limit[0] &&
  p[0] <= limit[2] &&
  p[1] >= limit[1] &&
  p[1] <= limit[3] &&
  !obstacles.some(([a, b, c, d]) => p[0] >= a && p[1] >= b && p[0] <= c && p[1] <= d)
function trim(p) {
  return [clamp(p[0], limit[0], limit[2]), clamp(p[1], limit[1], limit[3])]
}
export function nearest(input) {
  const p = trim(input)
  if (free(p)) return p
  let best = centres[roomAt(p)],
    len = distance(p, best)
  for (const [a, b, c, d] of obstacles) {
    for (const q of [
      [a - 0.04, p[1]],
      [c + 0.04, p[1]],
      [p[0], b - 0.04],
      [p[0], d + 0.04],
    ]) {
      if (free(q) && distance(p, q) < len) {
        best = q
        len = distance(p, q)
      }
    }
  }
  return best.slice()
}
export function stand(s, id) {
  const t = objectBase(s, id)
  if (t === 'hand' || t === 'floor' || !t) return position(s)
  if (Object.hasOwn(centres, t)) return centres[t].slice()
  if (t === 'bag') return [-2.31, 7.79]
  if (t === 'basket') return [-9.39, 1.63]
  if (s.items[t]?.at === 'floor' && s.items[t].spot) return nearest(s.items[t].spot)
  const p = targets[t]?.slice() || centres.lounge.slice()
  const o = s.items[id]
  if (t === 'counter' && o) p[0] += clamp((o.x - 17) * 0.175, -1.38, 1.38)
  if (t === 'desk' && o && o.x < 72) p[0] = -1.62
  if (t === 'table' && o) p[0] += clamp((o.x - 46) * 0.143, -0.5, 0.5)
  return nearest(p)
}
export function position(s) {
  if (s.spot && Number.isFinite(s.spot[0]) && Number.isFinite(s.spot[1])) return nearest(s.spot)
  return centres[s.x < 33 ? 'kitchen' : s.x < 64 ? 'lounge' : s.x < 81 ? 'study' : 'bedroom'].slice()
}
// Liang-Barsky line clip against the expanded furniture and wall rectangles.
function hits(p, q, [a, b, c, d]) {
  let low = 0,
    high = 1
  for (const [origin, delta, min, max] of [
    [p[0], q[0] - p[0], a, c],
    [p[1], q[1] - p[1], b, d],
  ]) {
    if (Math.abs(delta) < 1e-8) {
      if (origin < min || origin > max) return false
      continue
    }
    const u = (min - origin) / delta,
      v = (max - origin) / delta
    low = Math.max(low, Math.min(u, v))
    high = Math.min(high, Math.max(u, v))
    if (low > high) return false
  }
  return true
}
export const visible = (a, b) => !obstacles.some((o) => hits(a, b, o))
const corners = obstacles
  .flatMap(([a, b, c, d]) => [
    [a - 0.11, b - 0.11],
    [c + 0.11, b - 0.11],
    [a - 0.11, d + 0.11],
    [c + 0.11, d + 0.11],
  ])
  .filter(free)
const links = corners.map((p) => corners.map((q) => (visible(p, q) ? distance(p, q) : Infinity)))
export function path(from, to) {
  const start = nearest(from),
    end = nearest(to)
  if (visible(start, end)) return [start, end]
  const pts = [...corners, start, end],
    n = pts.length
  const dist = pts.map(() => Infinity),
    prev = [],
    used = new Set()
  dist[n - 2] = 0
  while (used.size < n) {
    let i = -1
    for (let k = 0; k < n; k++) if (!used.has(k) && (i === -1 || dist[k] < dist[i])) i = k
    if (!Number.isFinite(dist[i])) break
    if (i === n - 1) {
      const result = []
      for (let v = i; v !== undefined; v = prev[v]) result.unshift(pts[v])
      return result
    }
    used.add(i)
    for (let k = 0; k < n; k++)
      if (!used.has(k)) {
        const d = links[i]?.[k] ?? (visible(pts[i], pts[k]) ? distance(pts[i], pts[k]) : Infinity)
        if (dist[i] + d < dist[k]) {
          dist[k] = dist[i] + d
          prev[k] = i
        }
      }
  }
  return [start, start]
}
export function track(a, b) {
  const points = path(a, b),
    samples = [points[0]]
  for (let j = 1; j < points.length - 1; j++) {
    const p = points[j - 1],
      q = points[j],
      r = points[j + 1]
    let radius = Math.min(0.49, distance(p, q) * 0.45, distance(q, r) * 0.45)
    let curve
    do {
      const left = mix(q, p, radius / distance(p, q)),
        right = mix(q, r, radius / distance(q, r))
      curve = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12
        return mix(mix(left, q, t), mix(q, right, t), t)
      })
      radius *= 0.5
    } while (!curve.every((p, i) => free(p) && (!i || visible(curve[i - 1], p))) && radius > 0.01)
    samples.push(...curve)
  }
  samples.push(points.at(-1))
  const lengths = [0]
  for (let i = 1; i < samples.length; i++)
    lengths.push(lengths.at(-1) + distance(samples[i - 1], samples[i]))
  const length = lengths.at(-1)
  function at(s) {
    if (s <= 0) return samples[0]
    if (s >= length) return samples.at(-1)
    const i = lengths.findIndex((v) => v >= s)
    return mix(samples[i - 1], samples[i], (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1]))
  }
  function yaw(s) {
    const p = at(s - 0.27),
      q = at(s + 0.27)
    return Math.atan2(q[0] - p[0], q[1] - p[1])
  }
  return { length, at, yaw }
}
