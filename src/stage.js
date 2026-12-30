import * as T from 'three'
import { makeHouse } from './house.js'
import { pip, moves } from './pip.js'
import { inventory } from './props.js'
import { contact } from './model.js'
import { stride } from './stride.js'
import {
  centres,
  position,
  nearest,
  roomAt,
  clamp,
  delta,
  lerp,
  mix,
  ease,
  distance,
} from './navigation.js'
const $ = (s) => document.querySelector(s)
const canvas = $('#world'),
  view = $('#view')
const pi = Math.PI
const reduced = () => document.body.classList.contains('still')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(49, 1, 0.032, 80),
  focus = new T.Vector3()
let renderer,
  actor,
  home,
  furnish,
  shadow,
  journey,
  ready,
  frameId,
  state,
  moveTo,
  previous = 0,
  frozen = false
let yaw = 0.23,
  pitch = 0.277,
  radius = 3.16,
  userCamera = false,
  poseTime = 0,
  liftCamera = 0
let lastPlan = '',
  movement = 0
const pointers = new Map()
const ray = new T.Raycaster(),
  floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
function cameraAngle(p) {
  return p[1] > 3.55 ? pi - 0.185 : 0.23
}
function viewAt(p) {
  const narrow = camera.aspect < 0.84
  const dist = radius * (narrow ? 1.12 : 1)
  const angle = pitch + liftCamera,
    ground = dist * Math.cos(angle)
  focus.set(p.x, 0.779 + Math.min(0.68, Math.max(0, p.y)), p.z)
  camera.position
    .copy(focus)
    .add(new T.Vector3(Math.sin(yaw) * ground, Math.sin(angle) * dist, Math.cos(yaw) * ground))
  camera.lookAt(focus)
  home.reveal(camera, focus)
}
function resize() {
  if (!renderer || !canvas.clientWidth) return
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2600000 / (w * h))))
  renderer.setSize(w, h, false)
  const wide = Math.max(17.2, (Math.max(19.2, (14.6 * h) / Math.max(1, h - 150)) * w) / h),
    tall = (wide * h) / w
  Object.assign(topView, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2 })
  topView.updateProjectionMatrix()
  camera.aspect = w / h
  camera.fov = camera.aspect < 0.68 ? 55 : 49
  camera.updateProjectionMatrix()
  dirty = true
}
const topView = new T.OrthographicCamera(-10, 10, 10, -10, 0.01, 80)
topView.position.set(-3.75, 29, 9.28)
topView.lookAt(-3.75, 0, 3.55)
let overview = false
function showMap(open) {
  overview = open
  $('#leaveMap').hidden = !open
  $('#game').classList.toggle('overview', open)
  dirty = true
}
const observer = new ResizeObserver(resize)
let dirty = true
function updateHUD(p, pose) {
  const room = roomAt(p)
  if ($('#location').textContent !== room) {
    $('#location').textContent = room
    for (const b of document.querySelectorAll('[data-room]')) {
      b.classList.toggle('here', room === b.dataset.room)
      b.setAttribute('aria-current', room === b.dataset.room ? 'location' : 'false')
    }
  }
  canvas.dataset.pose = pose
}
function goal(s) {
  const p = position(s)
  if (['read', 'sit', 'sleep', 'rest'].includes(s.pose)) {
    if (s.near === 'sofa' || (s.near == null && roomAt(p) === 'lounge'))
      return { spot: [0.12, -2.414], height: 0.582, angle: 0 }
    if (s.near === 'bed' || roomAt(p) === 'bedroom')
      return { spot: [-7.4, 8.839], height: 0.872, angle: pi }
    if (s.near === 'stool') return { spot: [-0.11, 8.688], height: 0.532, angle: pi }
  }
  const facing = {
    counter: 2.85,
    pantry: -1.65,
    table: -2.87,
    stove: -2.9,
    sink: pi,
    desk: 0.16,
    computer: -0.6,
    bag: -0.74,
    basket: -2.21,
    lamp: 2.96,
    window: pi / 2,
    plant: 2.57,
    bookshelf: pi,
  }
  const work = ['work', 'cook', 'clean', 'write', 'water'].includes(s.pose)
  return {
    spot: p,
    height: 0.014,
    angle: work && Object.hasOwn(facing, s.near) ? facing[s.near] : userCamera ? yaw : cameraAngle(p),
  }
}
function commit(s) {
  state = s
  if (!actor) return
  const { spot, height, angle } = goal(s)
  actor.root.position.set(spot[0], height, spot[1])
  actor.root.rotation.y = angle
  home.set(s)
  furnish(s)
  actor.plan(
    s.pose,
    Object.values(s.items).some((o) => o.at === 'hand'),
  )
  updateHUD(spot, s.pose)
  shadow.visible = height < 0.07
  dirty = true
}
function cancel() {
  movement++
  if (journey) {
    const j = journey
    journey = null
    j.resolve()
  }
  frozen = false
  poseTime = 0
  lastPlan = ''
}
export function stop() {
  showMap(false)
  cancel()
  if (frameId) cancelAnimationFrame(frameId)
  frameId = 0
}
export function display(s) {
  cancel()
  commit(s)
  if (ready && actor && !frameId) {
    previous = 0
    frameId = requestAnimationFrame(tick)
  }
}
export function pauseScene(value) {
  frozen = value
}
export function skipScene() {
  if (journey) {
    const j = journey
    journey = null
    commit(j.next)
    j.resolve()
  }
}
function tick(time) {
  frameId = 0
  if ($('#game').hidden) return
  frameId = requestAnimationFrame(tick)
  const dt = previous ? Math.min(0.1, (time - previous) / 1000) : 0
  previous = time
  if (!actor || frozen || (!dirty && reduced() && !journey && !lastPlan)) return
  dirty = false
  let phase = null
  if (journey) {
    const j = journey
    j.elapsed += dt
    if (j.elapsed >= j.duration || reduced()) {
      journey = null
      commit(j.next)
      j.resolve()
    } else {
      const t = j.elapsed - j.down
      const r = actor.root
      if (t < 0) {
        const f = ease(j.elapsed / j.down),
          spot = mix(j.start, j.from, f)
        r.position.set(spot[0], lerp(j.startY, 0.014, f) + 0.102 * Math.sin(pi * f), spot[1])
      } else if (t < j.walk.duration) {
        phase = j.walk.sample(t)
        r.position.set(phase.p[0], 0.014, phase.p[1])
        r.rotation.y = phase.yaw
      } else {
        const f = ease(clamp((t - j.walk.duration) / j.up, 0, 1)),
          spot = mix(j.to, j.target.spot, f)
        r.position.set(spot[0], lerp(0.014, j.target.height, f) + 0.123 * Math.sin(pi * f), spot[1])
        r.rotation.y = j.target.angle
      }
      shadow.visible = r.position.y < 0.14
      updateHUD([r.position.x, r.position.z], 'walk')
    }
  }
  if (!userCamera) {
    const dest = cameraAngle(position(journey?.next || state))
    if (journey) {
      const t = ease(clamp(journey.elapsed / journey.duration, 0, 1))
      yaw = journey.cameraStart + delta(dest - journey.cameraStart) * t
    } else yaw += delta(dest - yaw) * (reduced() ? 1 : Math.min(1, dt * 3.5))
  }
  const inspect =
    !userCamera &&
    ['counter', 'desk', 'computer', 'table', 'lamp', 'basket', 'bag'].includes(
      (journey?.next || state).near,
    )
  liftCamera = lerp(liftCamera, inspect ? 0.286 : 0, reduced() ? 1 : Math.min(1, dt * 3.5))
  if (lastPlan) {
    poseTime += dt
    if (poseTime > moves[lastPlan]) {
      lastPlan = ''
      commit(state)
    }
  }
  actor.animate(dt, phase, reduced() && !lastPlan)
  const p = actor.root.position
  shadow.position.set(p.x, 0.024, p.z)
  viewAt(p)
  if (overview) home.reveal(topView, focus, true)
  renderer.render(scene, overview ? topView : camera)
  canvas.dataset.x = p.x.toFixed(3)
  canvas.dataset.z = p.z.toFixed(3)
  canvas.dataset.yaw = yaw.toFixed(3)
  canvas.dataset.held = actor.handProp.children.find((o) => o.visible)?.name || ''
}
export function performMove(name) {
  showMap(false)
  if (!actor || journey || !Object.hasOwn(moves, name)) return
  if (state.pose === 'read') furnish({ ...state, pose: 'stand' })
  lastPlan = name
  poseTime = 0
  actor.root.rotation.y = yaw
  actor.plan(
    name,
    Object.values(state.items).some((o) => o.at === 'hand'),
  )
  updateHUD(position(state), name)
  dirty = true
}
export async function go(s, next, instant = false) {
  cancel()
  const id = movement
  if (!actor) await ready
  if (id !== movement) return
  if (!actor || instant || reduced()) {
    commit(next)
    return
  }
  const actorPos = actor.root.position
  const start = [actorPos.x, actorPos.z],
    startY = actorPos.y
  const from = startY > 0.05 ? position(s) : nearest(start)
  const to = position(next),
    target = goal(next)
  const walk = stride(from, to, actor.root.rotation.y, target.angle)
  const down = startY > 0.05 ? 0.48 : 0,
    up = target.height > 0.05 ? 0.48 : 0
  const duration = down + walk.duration + up
  if (duration < 0.045) {
    commit(next)
    return
  }
  actor.plan(
    'stand',
    Object.values(s.items).some((o) => o.at === 'hand'),
  )
  if (s.pose === 'read') furnish({ ...s, pose: 'stand' })
  return new Promise((resolve) => {
    journey = {
      cameraStart: yaw,
      start,
      startY,
      from,
      to,
      target,
      walk,
      down,
      up,
      duration,
      elapsed: 0,
      next,
      resolve,
    }
  })
}
export function halt() {
  if (!journey || !actor) return null
  const spot = nearest([actor.root.position.x, actor.root.position.z])
  cancel()
  return spot
}
export const isReadyToMove = () => !!actor && !journey
export const isFollowing = () =>
  !overview &&
  !journey &&
  !frozen &&
  !pointers.size &&
  !lastPlan &&
  !$('#game').classList.contains('drawer')
export function nudge(x, z) {
  if (!actor) return
  const p = actor.root.position
  const [a, b] = journey?.to || [p.x, p.z]
  const facing = overview ? 0 : yaw
  moveTo(
    nearest([
      a + (x * Math.cos(facing) + z * Math.sin(facing)) * 1.14,
      b + (z * Math.cos(facing) - x * Math.sin(facing)) * 1.14,
    ]),
  )
}
function zoom(value) {
  radius = clamp(value, 1.93, 5.61)
  $('#zoomIn').disabled = radius <= 1.93
  $('#zoomOut').disabled = radius >= 5.61
  dirty = true
}
function input() {
  const gap = () => distance(...Array.from(pointers.values()).map((p) => [p.x, p.y]))
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      start: [e.clientX, e.clientY],
      moved: false,
    })
    if (pointers.size > 1) for (const item of pointers.values()) item.moved = true
  }
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    if (overview) {
      if (distance(p.start, [e.clientX, e.clientY]) > 5) p.moved = true
      return
    }
    const pinch = pointers.size === 2 ? gap() : 0
    if (!p.moved && distance(p.start, [e.clientX, e.clientY]) < 5) return
    p.moved = true
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (pointers.size === 2) {
      zoom((radius * pinch) / Math.max(1, gap()))
      return
    }
    yaw -= (dx * 5.72) / Math.min(980, canvas.clientWidth)
    pitch = clamp(pitch + dy * 0.005, 0.052, 1.147)
    userCamera = true
    dirty = true
  }
  canvas.onpointercancel = (e) => pointers.delete(e.pointerId)
  canvas.onlostpointercapture = canvas.onpointercancel
  canvas.onpointerup = (e) => {
    const p = pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if (!actor || !p || p.moved) return
    const box = canvas.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: ((e.clientX - box.left) / box.width) * 2 - 1,
        y: 1 - ((e.clientY - box.top) / box.height) * 2,
      },
      overview ? topView : camera,
    )
    const end = ray.ray.intersectPlane(floor, new T.Vector3())
    if (overview && end && (end.x < -11.25 || end.x > 3.75 || end.z < -3.55 || end.z > 10.65)) return
    if (end) moveTo(nearest([end.x, end.z]))
  }
  $('#overview').onclick = () => showMap(true)
  $('#leaveMap').onclick = () => showMap(false)
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (overview) return
    zoom(radius * Math.exp(e.deltaY * 0.00092))
  }
  $('#rooms').onclick = (e) => {
    const key = e.target.closest('[data-room]')?.dataset.room
    if (key) {
      showMap(false)
      userCamera = false
      moveTo(centres[key].slice())
    }
  }
  $('#follow').onclick = () => {
    showMap(false)
    userCamera = false
    pitch = 0.277
    zoom(3.16)
    if (actor && !journey) actor.root.rotation.y = goal(state).angle
  }
  $('#zoomIn').onclick = () => {
    showMap(false)
    zoom(radius - 0.43)
  }
  $('#zoomOut').onclick = () => {
    showMap(false)
    zoom(radius + 0.43)
  }
}
async function start() {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.11
  resize()
  observer.observe(view)
  home = makeHouse(scene)
  shadow = contact(scene, 0, 0.024, 0, 0.923, 0.623, 0.94)
  actor = await pip(scene)
  furnish = inventory(scene, actor.handProp)
  yaw = cameraAngle(position(state))
  commit(state)
  tick(performance.now())
  $('#loading').hidden = true
  canvas.dataset.ready = 'true'
}
export function mount(onWalk) {
  moveTo = onWalk
  input()
  ready = Promise.resolve()
    .then(start)
    .catch((err) => {
      console.error(err)
      $('#loading').textContent =
        'The 3D house needs WebGL 2. Enable graphics acceleration and reload to enter.'
    })
}
window.addEventListener('pagehide', (e) => {
  if (e.persisted) return
  stop()
  observer.disconnect()
  scene.traverse((o) => {
    o.geometry?.dispose()
    o.material?.map?.dispose()
    o.material?.dispose()
  })
  renderer?.dispose()
})
