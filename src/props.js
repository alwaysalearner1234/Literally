import { centres, clamp } from './navigation.js'
import { box as B, ball as S, cylinder as C, group, pages, ring, contact, pi } from './model.js'
import { objects } from './game.js'
const pale = 0xffeabc,
  brown = 0x9a532a,
  blue = 0x478daa,
  red = 0xab3734
function build(g, k, open) {
  if (k === 'bag') {
    B(g, 0, 0.346, 0, 0.627, 0.692, 0.344, blue, 0.135)
    ring(g, 0, 0.675, 0, 0.108, 0.019, blue).rotation.x = 0
    B(g, 0, 0.205, 0.164, 0.512, 0.266, 0.125, 0xd8a25f, 0.05)
    B(g, 0, 0.282, 0.229, 0.447, 0.015, 0.012, brown)
    B(g, 0.308, 0.187, 0, 0.171, 0.213, 0.245, blue, 0.058)
    if (open) B(g, 0, 0.663, 0, 0.558, 0.068, 0.287, 0x22231c, 0.033)
  } else if (k === 'basket') {
    B(g, 0, 0.186, 0, 0.834, 0.371, 0.546, 0xd18b3f, 0.048)
    B(g, 0, 0.376, 0, 0.732, 0.01, 0.486, 0x59351e)
    for (let i = 0; i < 6; i++) B(g, 0, 0.051 + i * 0.062, 0, 0.852, 0.017, 0.565, 0xf8bc69, 0.008)
    for (let i of [-1, 1]) ring(g, 0, 0.37, i * 0.239, 0.24, 0.019, 0x59675b).rotation.x = 0
  } else if (k === 'apple') {
    S(g, 0, 0.11, 0, 0.117, 0.12, 0.117, 0xd64129, 22)
    C(g, 0, 0.235, 0, 0.009, 0.074, brown)
    S(g, 0.042, 0.248, 0, 0.063, 0.014, 0.026, 0x6d962d).rotation.z = 0.3
  } else if (k === 'book' || k === 'notebook') {
    if (open) {
      for (let i of [-1, 1]) {
        const page = pages(g, i * 0.111, 0.004, 0, brown)
        page.rotation.z = i * 0.188
        B(page, 0, 0.053, 0, 0.222, 0.011, 0.292, pale)
        for (let j = 0; j < 8; j++) B(page, 0, 0.06, j * 0.028 - 0.103, 0.141, 0.002, 0.005, brown)
      }
    } else pages(g, 0, 0.002, 0, k === 'book' ? 0xb84e2b : 0x508067, 0.21)
  } else if (k === 'pencil') {
    B(g, 0, 0.04, 0, 0.304, 0.08, 0.135, 0xdf913e, 0.037)
    B(g, 0, 0.073, 0, 0.277, 0.018, 0.017, brown)
  } else if (k === 'bottle') {
    C(g, 0, 0.157, 0, 0.086, 0.314, 0x6db8bd)
    C(g, 0, 0.333, 0, 0.064, 0.044, blue)
    C(g, 0, 0.14, 0, 0.088, 0.059, pale)
  } else if (k === 'bread' || k === 'spare') {
    B(g, 0, 0.123, 0, 0.357, 0.233, 0.266, brown, 0.061)
    for (let i = -3; i <= 3; i++) B(g, i * 0.052, 0.203, 0, 0.048, 0.175, 0.243, 0xe8aa5b, 0.021)
    if (!open) {
      B(g, 0, 0.16, 0, 0.279, 0.344, 0.288, 0xeab493, 0.02)
      B(g, 0, 0.182, 0.151, 0.211, 0.164, 0.012, pale, 0.005)
      S(g, 0, 0.366, 0, 0.092, 0.092, 0.066, 0xb95737)
    }
  } else if (k === 'butter') {
    B(g, 0, 0.056, 0, 0.258, 0.114, 0.174, 0xf7edda, 0.024)
    B(g, 0, 0.121, 0, 0.224, 0.051, 0.136, 0xffc33d, 0.022)
    if (!open) B(g, 0, 0.147, 0, 0.273, 0.058, 0.186, 0x70a7ba, 0.022)
  } else if (k === 'jam') {
    C(g, 0, 0.119, 0, 0.089, 0.23, red)
    C(g, 0, 0.104, 0, 0.091, 0.081, pale)
    if (!open) C(g, 0, 0.241, 0, 0.092, 0.038, 0xe99571)
  } else if (k === 'cucumber') {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.053,
        z = (i % 2) * 0.085 - 0.042
      C(g, x, 0.013 * i + 0.01, z, 0.058, 0.023, 0x367b38)
      C(g, x, 0.013 * i + 0.023, z, 0.049, 0.005, 0xc6e699)
    }
  } else if (k === 'slice' || k === 'top') {
    B(g, 0, 0.029, 0, 0.236, 0.059, 0.229, brown, 0.028)
    B(g, 0, 0.06, 0, 0.216, 0.005, 0.208, pale, 0.002)
  } else if (k === 'berries') {
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * 1.047) * 0.077,
        z = Math.cos(i * 1.047) * 0.077
      S(g, x, 0.038, z, 0.043, 0.046, 0.045, 0xc22e3b)
      S(g, x, 0.081, z, 0.025, 0.01, 0.025, 0x4a8536)
    }
  } else if (k === 'plate') {
    C(g, 0, 0.022, 0, 0.176, 0.044, 0xe5f2eb, 0.225, 42)
    ring(g, 0, 0.046, 0, 0.225, 0.009, 0x548a88)
  } else if (k === 'knife') {
    B(g, -0.058, 0.016, 0, 0.157, 0.025, 0.037, 0x73949e, 0.011)
    B(g, 0.092, 0.016, 0, 0.172, 0.011, 0.038, 0xbbbcb9, 0.005)
  }
}

const surfaces = {
  sofa: [-0.58, 0.687, -2.52],
  table: [-1.095, 0.479, -0.946],
  lamp: [2.34, 0.01, -2.14],
  window: [3.43, 0.558, 0.24],
  bed: [-7.54, 0.944, 9.38],
  computer: [-0.782, 0.948, 9.69],
  stool: [-0.113, 0.643, 8.687],
  pantry: [-10.715, 0.945, -1.67],
  desk: [0, 0.943, 9.804],
  counter: [-7.5, 0.918, -0.86],
  plant: [2.738, 0.01, -2.15],
  stove: [-5.52, 1.144, -3],
  sink: [-8, 1.121, -3.02],
  bookshelf: [-2.47, 1.556, -2.85],
}
export function inventory(scene, carry) {
  const bank = new Map()
  const spread = group(scene)
  B(spread, 0, 0.006, 0, 0.208, 0.012, 0.195, 0xffcc39, 0.005)
  spread.children[0].material = spread.children[0].material.clone()
  return function sync(s) {
    for (const g of bank.values()) g.visible = false
    spread.visible = false
    const groups = {}
    function place(k) {
      if (groups[k]) return groups[k]
      const { x, at, spot } = s.items[k]
      const read = k === 'book' && s.pose === 'read' && (at === 'sofa' || at === 'hand')
      const open = read || s.open.includes(k)
      const key = k + open
      if (!bank.has(key)) {
        const g = group(scene)
        g.name = k
        build(g, k, open)
        contact(
          g,
          0,
          0.004,
          0,
          k === 'basket' || k === 'bag' ? 1.21 : 0.48,
          k === 'basket' || k === 'bag' ? 0.916 : 0.441,
          0.53,
        )
        bank.set(key, g)
      }
      const g = (groups[k] = bank.get(key))
      g.visible = true
      g.scale.setScalar(1)
      g.rotation.set(0, 0, 0)
      if (at === 'hand' || read) {
        carry.add(g)
        g.scale.setScalar(k === 'basket' || k === 'bag' ? 0.56 : 0.925)
        g.position.set(0, -0.045, 0.01)
      } else if (at === 'bag' || at === 'bread') g.visible = false
      else if (at === 'pocket' || Object.hasOwn(objects, at)) {
        const owner = place(at === 'pocket' ? 'bag' : at)
        owner.add(g)
        if (at === 'pocket') g.position.set(0.313, 0.201, 0)
        else if (at === 'basket') g.position.set(0, 0.33, 0)
        else if (at === 'plate')
          g.position.set(0, k === 'top' ? 0.184 : k === 'slice' ? 0.046 : 0.121, 0)
        else g.position.set(0, 0.149, 0)
      } else {
        scene.add(g)
        const [sx, sy, sz] = surfaces[at] || [0, 0.011, 0]
        g.position.set(sx, sy, sz)
        if (at === 'counter') {
          g.position.x += clamp((x - 17) * 0.164, -1.34, 1.34)
          if (Math.abs(g.position.x + 7.5) < 0.51) g.position.y = 0.948
        } else if (at === 'table') g.position.x += clamp((x - 46) * 0.112, -0.357, 0.357)
        else if (at === 'desk') {
          const n = x - 74.3
          g.position.x += Math.sign(n || 1) * (0.52 + Math.min(1.165, Math.abs(n) * 0.221))
        } else if (at === 'pantry') g.position.z += (x - 27) * 0.33
        else if (at === 'floor' || centres[at]) {
          const p = spot || centres[at] || (k === 'basket' ? [-9.98, 1.081] : [-2.8, 8.252])
          g.position.set(p[0], 0.012, p[1])
          if (k === 'bag') g.rotation.y = pi
        }
      }
      return g
    }
    for (const k of Object.keys(objects)) place(k)
    if (s.spread && s.items.slice.at === 'plate') {
      groups.plate.add(spread)
      spread.position.set(0, 0.109, 0)
      spread.visible = true
      spread.children[0].material.color.set(s.spread === 'jam' ? red : 0xffcc39)
    }
  }
}
