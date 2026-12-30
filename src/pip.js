import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import actorUrl from './pip.glb?url&inline'
import { scale } from './stride.js'
import { clamp, ease, lerp } from './navigation.js'
const pi = Math.PI,
  { sin, cos } = Math
const vector = (x, y, z) => new T.Vector3(x, y, z)
function joint(name, parent, x = 0, y = 0, z = 0) {
  const group = new T.Group()
  group.name = name
  group.position.set(x, y, z)
  parent.add(group)
  return group
}
// Limb segments share a rounded end at the joint. The knee is solved each
// frame from pelvis and ankle positions rather than swinging the entire foot.
const up = vector(0, 1, 0)
function limb(parent, name, mat, r) {
  const geo = new T.SphereGeometry(1, 14, 10)
  const parts = ['Upper', 'Lower'].map((k) => {
    const o = new T.Mesh(geo, mat)
    o.name = name + k
    o.castShadow = true
    o.receiveShadow = true
    parent.add(o)
    return o
  })
  const v = vector()
  return function pose(start, mid, end) {
    for (let i = 0; i < 2; i++) {
      const a = i ? mid : start,
        b = i ? end : mid,
        m = parts[i]
      v.subVectors(b, a)
      m.position.lerpVectors(a, b, 0.5)
      m.scale.set(r, v.length() * 0.5 + r * 0.8, r)
      m.quaternion.setFromUnitVectors(up, v.normalize())
    }
  }
}
export const moves = { wave: 2.2, dance: 3, jump: 0.9, spin: 1.35, bow: 1.45, stretch: 2.35 }
export async function pip(parent) {
  const root = joint('Root', parent),
    body = joint('Body', root)
  root.scale.setScalar(scale)
  const model = await new GLTFLoader().parseAsync(
    Uint8Array.from(atob(actorUrl.split(',')[1]), (c) => c.charCodeAt(0)).buffer,
    '',
  )
  const materials = {}
  model.scene.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    materials[o.material.name.slice(4)] = o.material
    if (o.material.name === 'Pip_080E10') o.material.roughness = 0.14
  })
  const take = (name, group, origin) => {
    const node = model.scene.getObjectByName('Rig' + name)
    node.name = name
    group.add(node)
    if (origin) node.position.sub(origin)
    return node
  }
  const torso = take('Hips', body),
    hip = torso.position.clone()
  const head = take('Head', torso, hip),
    neck = head.position.clone().add(hip)
  const collar = take('Collar', torso, hip)
  const knot = take('Knot', torso, hip)
  const handProp = joint('Carry', torso, 0, 0.19, 0.53)
  handProp.scale.setScalar(1 / scale)
  joint('Back', torso, 0, 0.24, -0.27)
  const limbs = [-1, 1].map((sign) => {
    const id = sign === 1 ? 'Left' : 'Right'
    const feel = take(id + 'Feel', head, neck),
      eye = take(id + 'Eye', head, neck)
    const foot = take(id + 'Foot', body)
    const hand = take(id + 'Hand', torso, hip)
    const arm = limb(torso, id + 'Arm', materials['87AE86'], 0.092)
    const leg = limb(body, id + 'Leg', materials['4C745A'], 0.122)
    return { sign, eye, feel, foot, hand, arm, leg }
  })
  let pose = 'stand',
    elapsed = 0,
    clock = 0,
    held = false
  function plan(name, carrying = false) {
    pose = name
    elapsed = 0
    held = carrying
  }
  function animate(dt, step, still = false) {
    clock += still ? 0 : dt
    elapsed += dt
    const t = still ? 0 : clock
    const a = step?.amount || 0,
      pulse = (step?.beat || 0) * pi
    const pivot = step?.pivot || 0,
      turn = step?.pivotT || 0
    const sway = sin(pulse) * a,
      bounce = sin(pulse) ** 2 * a,
      reach = cos(pulse) * a
    const action = step ? 'stand' : pose,
      duration = moves[action] || 1
    const u = still ? 0.45 : clamp(elapsed / duration, 0, 1),
      weight = sin(pi * u) ** 2
    const active = (...names) => names.includes(action)
    const seated = active('sit', 'read', 'rest', 'sleep') ? 1 : 0
    const reading = active('read') ? 1 : 0
    const asleep = active('sleep')
    const spin = active('spin') ? ease(u) * pi * 2 : 0
    const bow = active('bow') ? weight : 0
    const stretch = active('stretch') ? weight : 0
    const dance = active('dance', 'play') ? Math.min(1, weight * 3) : 0
    const wave = active('wave') ? Math.min(1, weight * 4) : 0
    const jump = active('jump') ? Math.max(0, 1 - ((u - 0.49) / 0.337) ** 2) : 0
    const crouch = active('jump')
      ? Math.exp(-(((u - 0.14) * 19) ** 2)) + Math.exp(-(((u - 0.84) * 16) ** 2))
      : 0
    const work = active('eat', 'drink', 'water', 'write', 'clean', 'work', 'cook', 'think')
      ? still
        ? 1
        : Math.min(1, weight * 2)
      : 0
    const lift = jump * 0.51 + Math.abs(sin(t * 7)) * 0.106 * dance
    const lean = 0.138 * a + bow * 0.85 + 0.13 * work + reading * 0.14 - 0.09 * stretch
    body.rotation.y = spin + sin(t * 6) * 0.22 * dance
    body.position.y = lift
    const breath = 0.012 * sin(t * 2)
    torso.position.set(
      -0.052 * sway + 0.082 * dance * sin(t * 7),
      0.452 + breath + 0.051 * bounce - 0.028 * a - 0.145 * seated - 0.117 * crouch,
      -0.018 * a - 0.06 * seated,
    )
    torso.rotation.set(
      lean,
      0.133 * reach - 0.18 * pivot + 0.05 * sin(t * 1.9),
      0.065 * sway - 0.075 * wave + 0.13 * sin(t * 7) * dance,
    )
    head.rotation.set(
      -lean * 0.52 + 0.225 * reading - 0.077 + 0.038 * sin(t * 2.18) + 0.025 * bounce + bow * 0.27,
      0.115 * sin(0.89 * t) * (1 - a) - 0.135 * reach + 0.11 * pivot,
      -0.048 + 0.057 * sin(1.4 * t) - 0.036 * sway - 0.104 * wave,
    )
    collar.rotation.z = 0.02 * sin(t * 2)
    knot.rotation.x = -0.089 + 0.16 * sway + 0.08 * work
    let blink = 1
    if (asleep) blink = 0.018
    else if (!still) {
      const gap = Math.min(Math.abs((t % 5.7) - 3.15), Math.abs((t % 11.4) - 9.18))
      blink = 0.026 + 0.974 * ease(clamp(gap / 0.115, 0, 1))
    }
    handProp.position.set(0, 0.18 + reading * 0.06 + 0.042 * work, 0.53 + 0.035 * work)
    handProp.rotation.x = reading ? 0.51 : 0
    for (const [i, { sign, eye, feel, foot, hand, arm, leg }] of limbs.entries()) {
      eye.scale.y = blink
      feel.rotation.set(
        -0.083 * a + 0.085 * sin(pulse * 2 - 0.55) * a + 0.046 * sin(t * 3.1 + sign),
        0,
        -sign * (0.037 * sin(t * 2.05) + 0.074 * bounce) + pivot * 0.11 + 0.084 * sway,
      )
      const f = step?.feet?.[i]
      const stepLift = pivot
        ? (sign * pivot > 0 ? Math.max(0, sin(turn * pi * 2)) : Math.max(0, -sin(turn * pi * 2))) * 0.065
        : 0
      foot.position.set(
        f?.x ?? sign * (0.2 + 0.043 * dance),
        f?.y ?? 0.106 + stepLift + seated * 0.012,
        f?.z ?? 0.336 * seated + 0.019 * sign * dance,
      )
      foot.rotation.set(f?.pitch ?? -0.375 * seated + 0.12 * jump, f?.yaw ?? 0.076 * sign, 0)
      const thigh = vector(sign * 0.178 + torso.position.x, torso.position.y + 0.008, torso.position.z)
      const ankle = foot.position.clone()
      const knee = thigh.clone().lerp(ankle, 0.51)
      const flex = Math.sqrt(Math.max(0.001, 0.053 - ankle.distanceToSquared(thigh) * 0.25))
      knee.z += flex * 0.72
      knee.x += sign * 0.02
      leg(thigh, knee, ankle)
      const hello = sign === 1 ? wave : 0
      const upArm = Math.max(hello, stretch, 0.78 * jump, dance * (0.56 + 0.39 * sin(t * 6.6 + sign)))
      const busy = held || reading ? 1 : work
      const shoulder = vector(sign * 0.259, 0.374, 0)
      const handPoint = vector(
        sign * (0.411 + 0.019 * a),
        0.039 + 0.043 * reach * reach,
        0.124 + sign * 0.275 * reach,
      )
      handPoint.lerp(
        vector(sign * (0.622 + hello * 0.1 * sin(u * 28)), 0.765 + hello * 0.065 * cos(u * 28), 0.185),
        upArm,
      )
      handPoint.lerp(vector(sign * 0.277, 0.16 + 0.058 * reading + 0.075 * work, 0.502), busy)
      hand.position.copy(handPoint)
      hand.rotation.set(-0.29 * sign * reach - 0.833 * busy, 0, sign * upArm * (pi + 0.31 * sin(u * 28)))
      const elbow = vector(
        sign * (0.418 + 0.19 * upArm),
        0.209 + 0.225 * upArm + 0.016 * sin(t * 2 + sign),
        -0.009 + sign * 0.166 * reach + 0.26 * busy,
      )
      arm(shoulder, elbow, handPoint)
    }
  }
  return { root, handProp, plan, animate }
}
