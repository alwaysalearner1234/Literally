import * as T from 'three'
import {
  box as B,
  ball as S,
  cylinder as C,
  ring,
  rod,
  group,
  contact,
  batch,
  mesh,
  glow,
  wood,
  weave,
  canvasTex,
  pages,
  mug,
  pick,
  pi,
  cos,
  sin,
  random,
  tau,
} from './model.js'
const oak = wood(0xd89a61),
  walnut = wood(0x91603c),
  gold = 0xc38b49,
  ink = 0x2b302e,
  cream = 0xf7e6c9,
  clay = 0xb95631,
  leaf = 0x36563b,
  green = 0x2f5343,
  plaster = 0xf2dfc6,
  amber = glow(0xffdc9e, 0.55)
const colors = [0xc06337, 0x416454, 0x774634, 0xdbb679, 0xd7d0b5, 0x607474]
function plant(g, x, y, z, s = 1, c = clay) {
  const p = group(g, x, y, z)
  p.scale.setScalar(s)
  C(p, 0, 0.16, 0, 0.16, 0.32, c, 0.213)
  C(p, 0, 0.32, 0, 0.227, 0.047, c)
  C(p, 0, 0.35, 0, 0.2, 0.012, 0x432515)
  contact(p, 0, 0.006, 0, 0.77, 0.72)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      h = 0.32 + random() * 0.55,
      b = 0.16 + random() * 0.28
    const start = [0.03 * cos(a), 0.338, 0.03 * sin(a)],
      end = [cos(a) * b * 0.76, h + 0.24, sin(a) * b * 0.76]
    rod(p, start, end, 0.011, leaf)
    const l = group(p, ...end, -a)
    const f = S(
      l,
      0.08,
      0.087,
      0,
      0.103,
      0.222,
      0.033,
      pick([0x467039, 0x56793d, 0x7b9944, 0x335c39, 0x234d33]),
      10,
    )
    f.rotation.z = -b * 2
  }
}
function print(g, x, y, z, w, h, scheme = 0) {
  const p = group(g, x, y, z)
  B(p, 0, 0, 0, w + 0.055, h + 0.055, 0.056, walnut, 0.01)
  B(p, 0, 0, 0.032, w, h, 0.009, cream)
  const tex = canvasTex(384, 512, (ctx, W, H) => {
    ctx.fillStyle = ['#dbad80', '#415e54', '#edc598', '#879e98'][scheme % 4]
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = scheme % 2 ? '#ffcb77' : '#c25d31'
    ctx.beginPath()
    ctx.arc(W * (scheme % 2 ? 0.37 : 0.62), 160, 87, 0, tau)
    ctx.fill()
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = (
        scheme % 2
          ? ['#eaa876', '#c06946', '#773f2c', '#213e3c']
          : ['#f8dbac', '#c76b43', '#4c6753', '#233f37']
      )[i]
      const a = H * (0.39 + i * 0.12)
      ctx.beginPath()
      ctx.moveTo(0, H)
      ctx.lineTo(0, a)
      for (let x = 0; x <= W; x += 4) ctx.lineTo(x, a + sin(x * 0.013 + i * 2.17 + scheme) * 50)
      ctx.lineTo(W, H)
      ctx.fill()
    }
    for (let i = 0; i < 29000; i++) {
      ctx.fillStyle = 'rgba(255,224,195,.09)'
      ctx.fillRect(random() * W, random() * H, 1, 1)
    }
  })
  mesh(p, new T.PlaneGeometry(w * 0.88, h * 0.9), new T.MeshStandardMaterial({ map: tex }), 0, 0, 0.04)
}
function books(p, x, y, z, n) {
  let h = 0
  for (let i = 0; i < n; i++) {
    let w = 0.044 + random() * 0.054
    h = 0.209 + random() * 0.137
    B(p, x + w * 0.5, y + h * 0.5, z, w, h, 0.182, pick(colors))
    B(p, x + w * 0.5, y + 0.067, z + 0.092, w * 0.8, 0.01, 0.006, gold)
    x += w + 0.007
  }
}
function shelf(p, x, z) {
  const g = group(p, x, 0, z)
  B(g, 0, 1.25, -0.189, 1.06, 2.5, 0.07, walnut)
  for (let s of [-1, 1]) B(g, s * 0.51, 1.25, 0, 0.06, 2.5, 0.43, oak)
  for (let i = 0; i < 6; i++) {
    const y = i * 0.462 + 0.123
    B(g, 0, y, 0, 1.04, 0.044, 0.43, oak)
    if (i === 2 || i === 5) {
      plant(g, -0.2, y + 0.022, 0.025, 0.41, cream)
      C(g, 0.218, y + 0.119, 0, 0.11, 0.2, clay, 0.089)
    } else books(g, -0.45, y + 0.021, 0.042, 8 + (i % 3))
  }
  contact(g, 0, 0.009, 0, 2, 0.99, 0.82)
}
function rug(g, x, z, w, d, base, edge) {
  const tex = canvasTex(1024, 768, (c, W, H) => {
    c.fillStyle = base
    c.fillRect(0, 0, W, H)
    for (const i of [18, 29, 82, 93]) {
      c.strokeStyle = edge
      c.lineWidth = i % 2 ? 3 : 6
      c.strokeRect(i, i, W - 2 * i, H - 2 * i)
    }
    function diamond(x, y, a, b, fill) {
      c.beginPath()
      c.moveTo(x - a, y)
      c.lineTo(x, y - b)
      c.lineTo(x + a, y)
      c.lineTo(x, y + b)
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    for (let i = 0; i < 21; i++) {
      for (const y of [56, H - 56]) diamond(56 + 45.6 * i, y, 17, 15, edge)
      if (i < 15) for (const x of [56, W - 56]) diamond(x, 56 + 46.85 * i, 16, 15, edge)
    }
    c.globalAlpha = 0.26
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const x = 154 + i * 143,
          y = 165 + j * 146
        diamond(x, y, 57, 59, edge)
        diamond(x, y, 46, 48, base)
        diamond(x, y, 9, 12, edge)
      }
    c.globalAlpha = 1
    for (let j = 0; j < H; j += 3) {
      c.fillStyle = 'rgba(128,65,33,.11)'
      c.fillRect(0, j, W, 1)
    }
    for (let j = 0; j < W; j += 3) {
      c.fillStyle = 'rgba(255,238,213,.17)'
      c.fillRect(j, 0, 1, H)
    }
  })
  const m = mesh(
    g,
    new T.PlaneGeometry(w, d),
    new T.MeshStandardMaterial({ map: tex, roughness: 1 }),
    x,
    0.009,
    z,
  )
  m.rotation.x = -pi / 2
  m.castShadow = false
  for (const i of [-1, 1])
    for (let j = 0; j < 75; j++)
      B(g, x + i * (w * 0.5 + 0.017), 0.007, z + d * (0.49 - j / 76), 0.069, 0.008, d / 123, cream)
}
function pendant(p, x, z, drop = 0.76) {
  rod(p, [x, 3.6, z], [x, 3.6 - drop, z], 0.009, ink)
  C(p, x, 3.6 - drop, z, 0.058, 0.165, gold)
  C(p, x, 3.514 - drop, z, 0.258, 0.185, green, 0.078)
  C(p, x, 3.42 - drop, z, 0.246, 0.009, amber)
  S(p, x, 3.413 - drop, z, 0.061, 0.057, 0.061, amber)
}
function portal(g, x, z, a, r) {
  const g1 = group(g, x, 0, z, a)
  // Round upper corners and oak reveals along the opening.
  for (let i of [-1, 1]) {
    const p = group(g1, i * r, 0, 0, i === 1 ? pi : 0)
    const h = 2.12,
      R = 0.79
    const shape = new T.Shape()
    shape.moveTo(0, h)
    shape.absarc(R, h, R, pi, pi / 2, true)
    shape.lineTo(R, 3.62)
    shape.lineTo(-0.18, 3.62)
    shape.lineTo(-0.18, h)
    shape.closePath()
    mesh(
      p,
      new T.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: false, curveSegments: 12 }),
      plaster,
      0,
      0,
      -0.14,
    )
    B(p, -0.09, 1.06, 0, 0.18, 2.12, 0.28, plaster)
    B(p, 0.005, 1.06, 0, 0.04, 2.12, 0.301, oak)
    const band = new T.Shape()
    band.absarc(R, h, R, pi, pi / 2, true)
    band.absarc(R, h, R - 0.03, pi / 2, pi, false)
    band.closePath()
    mesh(
      p,
      new T.ExtrudeGeometry(band, { depth: 0.3, bevelEnabled: false, curveSegments: 18 }),
      oak,
      0,
      0,
      -0.15,
    )
  }
  B(g1, 0, 3.26, 0, 2 * (r - 0.79), 0.7, 0.28, plaster)
  B(g1, 0, 2.9, 0, 2 * (r - 0.787), 0.035, 0.302, oak)
}
function windowWall(p, w, wall) {
  const h = 3.6,
    sw = w * 0.315
  B(p, 0, 0.26, 0, w, 0.52, 0.21, wall)
  B(p, 0, 3.375, 0, w, 0.45, 0.21, wall)
  for (const i of [-1, 1]) {
    B(p, i * (w / 2 + sw) * 0.5, 1.83, 0, w / 2 - sw, 2.64, 0.21, wall)
    B(p, i * sw, 1.83, 0.013, 0.114, 2.69, 0.25, oak)
    // Draped linen folds
    for (let k = 0; k < 9; k++) {
      const f = S(
        p,
        i * (sw - 0.19 + 0.069 * k),
        1.68,
        0.224 + 0.044 * (k % 2),
        0.085,
        1.631,
        0.086,
        weave(k % 2 ? 0xf6e4c7 : 0xe5ccac),
      )
      f.scale.y = 1.614
      C(p, f.position.x, 1.68, f.position.z, 0.085, 3.16, f.material, 0.057, 12)
    }
  }

  for (let i = -1; i <= 1; i++) B(p, i * sw * 0.5, 1.825, 0.016, 0.049, 2.665, 0.105, walnut)
  B(p, 0, 2.396, 0.02, sw * 2, 0.068, 0.1, walnut)
  B(p, 0, 0.504, 0.075, sw * 2 + 0.16, 0.093, 0.358, oak, 0.02)
  rod(p, [-sw - 0.51, 3.25, 0.198], [sw + 0.51, 3.25, 0.198], 0.027, ink)
  B(p, 0, 3.08, 0.188, sw * 2 + 0.45, 0.05, 0.103, oak)
}
export function makeHouse(scene) {
  const architecture = group(scene),
    floor = group(scene),
    cuts = [],
    rooms = []
  const glowLamp = glow(0xffe2b5, 0.06),
    monitor = glow(0x202a29, 0.05)
  const lamp = new T.PointLight(0xffb65c, 0, 3.9, 2)
  lamp.position.set(2.6, 1.67, -2.49)
  scene.add(lamp)
  const sun = new T.DirectionalLight(0xffebc9, 2.24)
  sun.position.set(5, 10, -1.92)
  sun.target.position.set(-3.75, 0, 3.55)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.1, far: 37 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00017
  sun.shadow.normalBias = 0.014
  sun.shadow.radius = 3.1
  scene.add(new T.HemisphereLight(0xfff7eb, 0xf3cba6, 1.47), sun, sun.target)
  const fill = new T.DirectionalLight(0xe1f2ff, 0.68)
  fill.position.set(-4, 6, 6)
  scene.add(fill)
  scene.background = new T.Color(0xfdead2)
  scene.fog = new T.FogExp2(0xffedd3, 0.028)
  function movable(x, z, a = 0, bounds = null) {
    const g = group(architecture, x, 0, z, a)
    if (bounds) cuts.push({ g, bounds })
    rooms.push(g)
    return g
  }
  // Wide boards with staggered joints, low bevels and grain
  B(floor, -3.75, -0.058, 3.55, 15.16, 0.1, 14.38, walnut)
  const planks = [0xda9e69, 0xe2ae7b, 0xe6b680, 0xc98d57, 0xd9965a, 0xdca170, 0xcf9060].map(wood)
  for (let n = 0; n < 46; n++) {
    let x = -11.29
    while (x < 3.77) {
      const len = Math.min(3.8 - x, x < -11 ? 0.86 + random() * 2.11 : 2.43 + random() * 0.81)
      B(
        floor,
        x + len / 2,
        -0.026,
        -3.425 + n * 0.31,
        Math.max(0.006, len - 0.005),
        0.05,
        0.306,
        pick(planks),
      )
      x += len
    }
  }
  batch(floor, false)
  const roof = group(architecture)
  B(roof, -3.75, 3.68, 3.55, 15.16, 0.15, 14.37, cream).castShadow = false
  // Exterior plaster walls and broad bay windows. Each side cuts away behind the camera.
  for (const [x, z, a, w, win, wall] of [
    [0, -3.55, 0, 7.5, false, 0xeedac0],
    [-7.5, -3.55, 0, 7.5, true, plaster],
    [0, 10.65, pi, 7.5, true, 0x9da992],
    [-7.5, 10.65, pi, 7.5, false, 0x738b7c],
    [3.75, 0, -pi / 2, 7.1, true, plaster],
    [3.75, 7.1, -pi / 2, 7.1, false, 0xe8d9bd],
    [-11.25, 0, pi / 2, 7.1, false, 0xeee1c4],
    [-11.25, 7.1, pi / 2, 7.1, true, plaster],
  ]) {
    const g = movable(x, z, a)
    cuts.push({ g, outer: [x, z, sin(a), cos(a)] })
    if (win) windowWall(g, w, wall)
    else B(g, 0, 1.8, 0, w, 3.6, 0.21, wall)
    B(g, 0, 0.074, 0.11, w, 0.148, 0.083, walnut)
    B(g, 0, 3.522, 0.11, w, 0.136, 0.21, oak)
    if (a === 0 && !win) {
      print(g, -1.04, 2.082, 0.139, 0.81, 1.137)
      print(g, 0, 2.177, 0.139, 0.91, 1.285, 1)
      print(g, 1.04, 2.063, 0.139, 0.81, 1.137, 2)
    }
    if (a === pi && !win) print(g, 0, 2.145, 0.139, 1.229, 1.25, 3)
    if (a === -pi / 2 && !win) {
      print(g, -1.29, 2.05, 0.139, 1.01, 1.28, 2)
      print(g, 0.11, 1.93, 0.139, 0.89, 1.09, 3)
    }
    if (!win && a === pi / 2) print(g, -1.26, 1.92, 0.14, 1.07, 1.31, 1)
  }
  function partition(x, z, a, w) {
    const g = movable(x, z, a)
    cuts.push({ g, divider: true, bounds: [x, z, a ? 0.27 : w, 3.6, a ? w : 0.27] })
    B(g, 0, 1.8, 0, w, 3.6, 0.28, plaster)
    B(g, 0, 0.073, 0, w, 0.145, 0.321, walnut)
    B(g, 0, 3.47, 0, w, 0.205, 0.308, oak)
    if (w > 2.29)
      for (const s of [-1, 1])
        print(group(g, 0, 0, 0, s === 1 ? 0 : pi), 0, 1.921, 0.154, 0.83, 1.083, s === 1 ? 1 : 3)
  }
  partition(-3.75, -2.91, pi / 2, 1.28)
  partition(-3.75, 3.55, pi / 2, 2.97)
  partition(-3.75, 10, pi / 2, 1.3)
  partition(-10.236, 3.55, 0, 2.04)
  partition(-3.75, 3.55, 0, 4.08)
  partition(2.728, 3.55, 0, 2.044)
  for (const [x, z, a, w] of [
    [-3.75, -0.11, pi / 2, 2.08],
    [-3.75, 7.211, pi / 2, 2.08],
    [-7.5, 3.55, 0, 1.8],
    [0, 3.55, 0, 1.8],
  ]) {
    const g = movable(x, z, a)
    portal(g, 0, 0, 0, w)
    cuts.push({ g, arch: true, bounds: [x, z, a ? 0.33 : w * 2 + 0.4, 3.65, a ? w * 2 + 0.4 : 0.33] })
  }
  const decor = movable(0, 0)
  for (const z of [-2.8, 2.8, 4.3, 9.9]) B(roof, -3.75, 3.46, z, 14.93, 0.28, 0.135, oak)
  for (const x of [-7.5, 0])
    for (const z of [0, 7.1])
      rug(
        decor,
        x,
        z,
        x === 0 && z === 0 ? 4.73 : 3.54,
        3.45,
        x === 0 ? '#f3d9ad' : '#ce8859',
        x === 0 ? '#ab5435' : '#f5d190',
      )
  // Lounge
  const sofa = movable(0, -2.725, 0, [0, -2.72, 3.81, 1.19, 1.31])
  contact(sofa, 0, 0.015, 0, 5.6, 2.416, 0.9)
  const fern = weave(0x315a4c),
    juniper = weave(0x446e5e)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) C(sofa, i * 1.604, 0.13, j * 0.394, 0.061, 0.255, walnut, 0.073)
  B(sofa, 0, 0.293, 0, 3.72, 0.362, 1.156, fern, 0.144)
  B(sofa, 0, 0.737, -0.366, 3.725, 1.021, 0.412, fern, 0.163)
  for (const s of [-1, 1]) {
    B(sofa, s * 1.743, 0.58, 0, 0.365, 0.788, 1.176, fern, 0.165)
    B(sofa, s * 0.778, 0.543, 0.132, 1.541, 0.28, 0.941, juniper, 0.114)
    B(sofa, s * 0.78, 0.994, -0.142, 1.551, 0.881, 0.369, juniper, 0.173).rotation.x = -0.126
    const cushion = B(sofa, s * 1.213, 0.958, 0.16, 0.589, 0.582, 0.257, weave(0xffe8c1), 0.126)
    cushion.rotation.set(-0.19, -s * 0.32, s * 0.216)
    const small = B(
      sofa,
      s * 0.887,
      0.877,
      0.29,
      0.47,
      0.437,
      0.244,
      weave(s === 1 ? 0xc85b31 : 0xe29a52),
      0.119,
    )
    small.rotation.set(-0.24, -s * 0.1, -s * 0.169)
  }
  const side = movable(0, 0, 0, [-2.96, -2.89, 1.33, 3.3, 1.23])
  shelf(side, -2.664, -3.091)
  plant(side, -3.07, 0, -2.48, 1.38)
  const deskLamp = movable(0, 0, 0, [2.9, -2.61, 1.38, 2.22, 1.19])
  plant(deskLamp, 3.117, 0, -2.683, 1.57, cream)
  C(deskLamp, 2.172, 0.052, -2.519, 0.28, 0.101, ink)
  C(deskLamp, 2.172, 1, -2.519, 0.02, 1.94, gold)
  C(deskLamp, 2.172, 1.825, -2.519, 0.348, 0.476, glowLamp, 0.23, 40)
  ring(deskLamp, 2.172, 1.586, -2.519, 0.344, 0.009, gold)
  const table = movable(-1.061, -0.964, 0, [-1.06, -0.96, 1.04, 0.55, 0.88])
  contact(table, 0, 0.018, 0, 1.83, 1.35, 0.65)
  for (let i = 0; i < 3; i++)
    rod(
      table,
      [0.352 * sin((i * tau) / 3), 0, 0.352 * cos((i * tau) / 3)],
      [0.22 * sin((i * tau) / 3), 0.423, 0.22 * cos((i * tau) / 3)],
      0.051,
      walnut,
    )
  C(table, 0, 0.436, 0, 0.542, 0.085, oak, 0.53, 48)
  const corner = movable(3.05, 2.51, 0, [3.05, 2.67, 0.95, 2.3, 1.23])
  plant(corner, 0, 0, 0, 1.65, clay)
  const cabinet = movable(-2.616, 3.033, pi, [-2.62, 3.03, 1.58, 1.24, 0.65])
  B(cabinet, 0, 0.453, 0, 1.484, 0.743, 0.483, walnut, 0.029)
  for (let i = -1; i <= 1; i++) {
    B(cabinet, i * 0.475, 0.461, 0.249, 0.453, 0.643, 0.057, oak, 0.013)
    S(cabinet, i * 0.475, 0.567, 0.298, 0.032, 0.032, 0.032, gold)
  }
  plant(cabinet, 0.374, 0.824, 0.042, 0.553, cream)
  pages(cabinet, -0.355, 0.824, 0, clay, 0.05)
  // Kitchen
  const back = movable(-7.5, 0, 0, [-7.5, -3.08, 6.96, 1.05, 0.88])
  B(back, 0, 0.505, -3.038, 6.91, 0.919, 0.772, green, 0.036)
  B(back, 0, 1.016, -3.019, 6.97, 0.109, 0.91, cream, 0.032)
  for (let i = -5; i <= 5; i++) {
    B(back, i * 0.611, 0.539, -2.637, 0.59, 0.773, 0.042, 0x476652, 0.011)
    B(back, i * 0.611, 0.73, -2.595, 0.181, 0.025, 0.055, gold, 0.012)
  }
  B(back, -0.5, 1.079, -3.033, 1.092, 0.024, 0.587, 0x848d85, 0.011)
  C(back, -0.5, 1.311, -3.318, 0.026, 0.498, gold)
  rod(back, [-0.5, 1.545, -3.318], [-0.5, 1.545, -3.03], 0.028, gold)
  C(back, -0.5, 1.508, -3.031, 0.034, 0.101, gold)
  B(back, 2.017, 1.085, -3, 0.933, 0.036, 0.623, ink, 0.01)
  for (const i of [1.803, 2.201])
    for (const j of [-3.162, -2.858]) ring(back, i, 1.11, j, 0.121, 0.011, 0xb3a995)
  plant(back, -2.104, 1.074, -2.914, 0.827, cream)
  for (let i = 0; i < 3; i++) {
    C(back, 0.85 + i * 0.236, 1.204, -3.13, 0.108, 0.263, cream)
    C(back, 0.85 + i * 0.236, 1.351, -3.13, 0.112, 0.047, walnut)
  }
  const pantry = movable(-10.86, -1.69, pi / 2, [-10.86, -1.69, 0.8, 2.77, 2.92])
  B(pantry, 0, 1.295, -0.114, 2.884, 2.59, 0.301, green)
  for (const side of [-1, 1]) B(pantry, side * 1.399, 1.339, 0, 0.097, 2.68, 0.647, oak)
  for (let i = 0; i < 4; i++) {
    const y = 0.273 + i * 0.641
    B(pantry, 0, y, 0, 2.704, 0.061, 0.648, oak)
    if (i !== 1)
      for (let j = 0; j < 8; j++) {
        const h = 0.195 + random() * 0.201,
          x = -1.164 + 0.33 * j
        C(pantry, x, y + 0.031 + h * 0.5, 0.073, 0.136, h, pick(colors))
        C(pantry, x, y + h + 0.041, 0.073, 0.14, 0.041, cream)
      }
  }
  const island = movable(-7.5, -0.949, 0, [-7.5, -0.95, 3.24, 0.88, 1.06])
  B(island, 0, 0.407, 0, 3.12, 0.806, 0.952, walnut, 0.056)
  for (let j = 0; j < 44; j++)
    for (let i of [-1, 1])
      B(island, -1.523 + j * 0.071, 0.408, i * 0.477, 0.048, 0.757, 0.056, oak, 0.009)
  B(island, 0, 0.853, 0, 3.245, 0.117, 1.096, cream, 0.05)
  B(island, 0, 0.926, 0.068, 1.026, 0.036, 0.769, oak, 0.018)
  contact(island, 0, 0.017, 0, 5.34, 2.23, 0.84)
  for (let i of [-1, 1]) pendant(roof, -7.5 + i * 0.849, -0.96, 1.01)
  const fridge = movable(-10.65, 2.53, pi / 2, [-10.65, 2.53, 1.2, 2.44, 1.418])
  B(fridge, 0, 1.147, 0, 1.227, 2.289, 0.927, 0xc6cbbb, 0.103)
  for (const [y, h] of [
    [0.417, 0.75],
    [1.545, 1.466],
  ]) {
    B(fridge, 0, y, 0.426, 1.236, h, 0.209, cream, 0.058)
    B(fridge, -0.491, y, 0.577, 0.047, h * 0.546, 0.071, ink, 0.02)
  }
  const alcove = movable(-4.8, 2.982, pi, [-4.8, 2.982, 1, 1.6, 0.744])
  shelf(alcove, 0, 0)
  // Bedroom
  const bed = movable(-7.5, 9.202, pi, [-7.5, 9.24, 2.94, 1.17, 2.403])
  B(bed, 0, 0.307, 0, 2.583, 0.454, 2.416, walnut, 0.057)
  B(bed, 0, 0.802, -1.193, 2.73, 1.531, 0.169, oak, 0.057)
  for (let i = 0; i < 28; i++)
    B(bed, -1.283 + i * 0.095, 1.141, -1.093, 0.055, 0.696, 0.062, walnut, 0.022)
  B(bed, 0, 0.637, 0, 2.492, 0.362, 2.366, weave(cream), 0.145)
  B(bed, 0, 0.813, 0.36, 2.551, 0.231, 1.756, weave(0xcc693f), 0.101)
  B(bed, 0, 0.935, -0.342, 2.553, 0.094, 0.363, weave(0xeea366), 0.046)
  B(bed, 0, 0.96, 0.78, 2.585, 0.088, 0.516, weave(0xf9d4a0), 0.042)
  for (const s of [-1, 1]) {
    B(bed, s * 0.575, 0.903, -0.797, 1.08, 0.243, 0.61, weave(cream), 0.119).rotation.x = -0.21
    B(bed, s * 1.777, 0.341, -0.853, 0.673, 0.68, 0.647, oak, 0.041)
    C(bed, s * 1.777, 0.91, -0.853, 0.031, 0.46, gold)
    C(bed, s * 1.777, 1.213, -0.853, 0.206, 0.376, amber, 0.144)
    S(bed, s * 1.777, 0.779, -0.853, 0.107, 0.162, 0.107, green)
  }
  contact(bed, 0, 0.014, 0, 4.53, 4.28)
  const wardrobe = movable(-10.686, 4.944, pi / 2, [-10.7, 4.95, 1, 2.92, 2.23])
  B(wardrobe, 0, 1.365, 0, 2.101, 2.706, 0.743, walnut, 0.032)
  for (let i of [-1, 1]) {
    B(wardrobe, 0.51 * i, 1.366, 0.387, 1.01, 2.579, 0.078, oak, 0.021)
    B(wardrobe, 0.091 * i, 1.26, 0.468, 0.031, 0.28, 0.081, gold, 0.015)
  }
  const leafy = movable(-4.784, 4.08, 0, [-4.784, 4.08, 1.44, 2.1, 1.3])
  plant(leafy, 0, 0, 0.289, 1.176)
  // Study
  const desk = movable(0, 9.933, pi, [0, 9.933, 3.956, 1.61, 1.114])
  B(desk, 0, 0.886, 0, 3.931, 0.106, 1.049, oak, 0.034)
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) B(desk, 1.824 * i, 0.445, 0.417 * j, 0.097, 0.86, 0.106, walnut)
    B(desk, 1.316 * i, 0.764, 0, 0.956, 0.171, 0.94, walnut, 0.015)
  }
  B(desk, 0, 0.974, 0.043, 0.852, 0.057, 0.569, ink, 0.026)
  B(desk, 0, 1.258, -0.213, 0.841, 0.556, 0.053, ink, 0.023).rotation.x = -0.13
  monitor.userData.live = true
  B(desk, 0, 1.263, -0.177, 0.78, 0.479, 0.011, monitor).rotation.x = -0.13
  mug(desk, 1.067, 0.947, -0.26)
  C(desk, -1.427, 1.059, -0.292, 0.09, 0.23, clay)
  for (let i = -2; i < 3; i++)
    C(desk, -1.43 + i * 0.032, 1.2, -0.287, 0.013, 0.331, pick(colors)).rotation.z = -0.098 * i
  const stool = movable(-0.113, 8.687, 0, [-0.11, 8.6, 0.711, 0.728, 0.762])
  C(stool, 0, 0.574, 0, 0.318, 0.125, weave(clay))
  for (const s of [-1, 1])
    for (const j of [-1, 1])
      rod(stool, [0.187 * s, 0.539, 0.187 * j], [0.231 * s, 0, 0.231 * j], 0.032, walnut)
  contact(stool, 0, 0.014, 0, 1.236, 1.11)
  const bookshelves = movable(3.38, 8.942, -pi / 2, [3.38, 8.942, 0.633, 2.566, 3.24])
  for (let i = -1; i <= 1; i++) shelf(bookshelves, i * 1.06, 0)
  const plant2 = movable(-2.918, 9.755, 0, [-2.918, 9.755, 1.342, 2.45, 1.207])
  plant(plant2, 0, 0, 0, 1.966, cream)
  const chair = movable(2.81, 4.395, -0.69, [2.81, 4.395, 1.77, 1.291, 1.777])
  B(chair, 0, 0.398, 0, 1.276, 0.547, 1.141, weave(clay), 0.176)
  B(chair, 0, 0.878, -0.364, 1.244, 1.011, 0.42, weave(clay), 0.185)
  B(chair, 0, 0.878, -0.22, 0.704, 0.54, 0.381, weave(cream), 0.176)
  for (const s of [-1, 1]) B(chair, 0.527 * s, 0.627, 0, 0.279, 0.655, 1.193, weave(clay), 0.126)
  plant(chair, -0.868, 0, 0.703, 0.818)
  const world = group(scene)
  // Layers of sunlit tree canopies and distant hills outside every window.
  const skyTex = canvasTex(64, 512, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#6ba7cc')
    grad.addColorStop(0.47, '#d7e9ec')
    grad.addColorStop(0.63, '#ecdfc6')
    grad.addColorStop(1, '#849868')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
  })
  const sky = mesh(
    scene,
    new T.SphereGeometry(52, 32, 16),
    new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false }),
    0,
    0,
    0,
  )
  sky.castShadow = false
  for (let i = 0; i < 74; i++) {
    const a = i * 2.399,
      r = 13.3 + random() * 6.7,
      x = -3.75 + r * sin(a),
      z = 3.55 + r * cos(a)
    const h = -0.77 + random() * 2.86
    C(world, x, (h - 3.85) / 2, z, 0.135, h + 2.65, walnut, 0.079, 8)
    for (let k = 0; k < 4; k++)
      S(
        world,
        x + random() * 2 - 1,
        h - random() * 2,
        z + random() * 2 - 1,
        1.43,
        1.56,
        1.31,
        pick([0x8fad76, 0x9faa68, 0x6f9772, 0xb0ae61, 0x577c66]),
        12,
      )
  }
  for (let i = 0; i < 13; i++)
    S(
      world,
      24 * sin((i * tau) / 13) - 3.75,
      -4,
      25 * cos((i * tau) / 13) + 3.55,
      12,
      6 + random() * 3,
      9,
      0x879c8a,
    )
  B(world, -3.75, -1.938, 3.55, 70, 0.2, 70, 0x96a468)
  batch(world, false)
  for (const g of rooms) batch(g, !cuts.some((c) => c.g === g && c.outer))
  // A single room-scale shadow map, plus soft contact shadows under furniture.
  for (const cut of cuts)
    if (cut.bounds) {
      const [x, z, w, h, d] = cut.bounds
      cut.box = new T.Box3(
        new T.Vector3(x - w / 2, 0.001, z - d / 2),
        new T.Vector3(x + w / 2, h, z + d / 2),
      )
      // Include projecting leaves, handles and shades, without the large soft shadows.
      if (!cut.arch)
        cut.g.traverse((m) => {
          if (m.isMesh && !m.material.transparent) cut.box.expandByObject(m)
        })
      cut.box.expandByVector(new T.Vector3(0.19, 0.093, 0.19))
    }
  const ray = new T.Ray(),
    hit = new T.Vector3()
  const daylight = scene.background,
    haze = scene.fog,
    backdrop = new T.Color(0x202c26)
  function reveal(cam, target, overview = false) {
    scene.fog = overview ? null : haze
    scene.background = overview ? backdrop : daylight
    world.visible = sky.visible = !overview
    roof.visible = !overview && cam.position.y < 3.27
    ray.origin.copy(cam.position)
    ray.direction.subVectors(target, cam.position)
    const dist = ray.direction.length()
    ray.direction.normalize()
    for (const { g, box, outer, arch, divider } of cuts) {
      if (outer || divider || arch) g.scale.y = overview ? 0.09 : 1
      if (overview) {
        g.visible = !arch
        continue
      }
      if (outer) {
        const [x, z, dx, dz] = outer
        g.visible = (cam.position.x - x) * dx + (cam.position.z - z) * dz > 0.4
      } else {
        const crop =
          box.containsPoint(cam.position) ||
          (ray.intersectBox(box, hit) && hit.distanceTo(cam.position) < dist - 0.22)
        g.visible = !crop
      }
    }
  }
  return {
    reveal,
    set(s) {
      lamp.intensity = s.light ? 4.54 : 0
      glowLamp.emissiveIntensity = s.light ? 1.7 : 0.06
      monitor.color.set(s.screen ? 0x76bcc7 : 0x202a29)
      monitor.emissive.set(s.screen ? 0x80bbc8 : 0x202a29)
      monitor.emissiveIntensity = s.screen ? 0.49 : 0
    },
  }
}
