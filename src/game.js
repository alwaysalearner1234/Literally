import { position, stand, roomAt, objectBase, nearest } from './navigation.js'
export const rooms = { kitchen: 17, lounge: 48, study: 72, bedroom: 90 }
export const places = {
  counter: [17, 55, 23],
  pantry: [27, 41, 4],
  stove: [4, 45, 3],
  sink: [17, 43, 4],
  sofa: [45, 55, 12],
  table: [48, 67, 11],
  bookshelf: [36, 41, 3],
  plant: [31, 37, 2],
  lamp: [59, 55, 3],
  desk: [74.3, 50.6, 13.5],
  computer: [73.6, 45, 3],
  stool: [74, 66, 3],
  bed: [91, 60, 12],
  window: [51, 28, 5],
  floor: [50, 86, 92],
}
// Keep the original inventory slots for saved turns. Movement now uses spot, a
// pair of coordinates in metres, and near identifies the last interaction.
export const objects = {
  bread: ['Bread packet', 'bread', 'counter', 9.83, 56, 4.15],
  butter: ['Butter tub', 'butter', 'counter', 13.4, 57, 3.36],
  plate: ['Plate', 'plate', 'counter', 17.4, 56, 5.35],
  knife: ['Spreader', 'knife', 'counter', 20.4, 59, 3.34],
  cucumber: ['Cucumber', 'greens', 'counter', 23.7, 57.6, 4.41],
  spare: ['Spare loaf', 'bread', 'pantry', 26.1, 39.8, 3.18],
  jam: ['Jam', 'jar', 'pantry', 28.2, 39.8, 2.18],
  berries: ['Berries', 'berries', 'table', 49.4, 68, 3.9],
  book: ['Book', 'book', 'table', 46.1, 68, 3.4],
  bottle: ['Water bottle', 'bottle', 'desk', 68, 48, 3.25],
  notebook: ['Notebook', 'book', 'desk', 77.98, 49.6, 3.31],
  pencil: ['Pencil case', 'pencil', 'desk', 80.34, 48.1, 3.44],
  apple: ['Apple', 'apple', 'table', 43.66, 66, 2.1],
  bag: ['Backpack', 'bag', 'floor', 81, 76, 6.27],
  basket: ['Basket', 'basket', 'floor', 6, 81, 5.64],
  slice: ['A slice', 'slice', 'bread', 0, 0, 3.08],
  top: ['Second slice', 'slice', 'bread', 0, 0, 3.08],
}
export const poseNames = [
  'stand',
  'sit',
  'sleep',
  'dance',
  'wave',
  'jump',
  'think',
  'read',
  'work',
  'stretch',
  'look',
  'walk',
  'spin',
  'eat',
  'drink',
  'laugh',
  'bow',
  'play',
  'water',
  'clean',
  'write',
  'cook',
  'rest',
]
export const actions = {
  walk: 'target a room, piece of furniture or object',
  pose: 'target one pose, optionally at a destination',
  carry: 'target a movable object, take it in hand',
  put: 'target movable object, destination a room, surface, bag, basket, plate, pocket or bread. Follow the destination of a carried container.',
  open: 'target bread, spare, jam, butter or bag',
  close: 'target one of the same containers',
  spread: 'target butter or jam, destination slice. Needs an open container and slice on the plate.',
  scoop: 'target butter or jam with knife',
  on: 'target lamp or computer',
  off: 'target lamp or computer',
  buy: 'target small, large, butter or cucumber on computer. Loaf choices replace each other.',
  remove: 'target small, large, butter or cucumber from online cart',
  pay: 'confirm grocery order within budget',
  finish: 'target sandwich or toast to serve a correctly prepared plate',
  clear: 'target plate or cart to start it again. Restore used ingredients.',
  interact:
    'target any visible feature (even one without an ID). Destination a room or surface. Show an interaction using the description in the reply.',
}
export const prices = { small: 40, large: 65, butter: 35, cucumber: 20 }
export const cost = (s) => s.cart.reduce((v, i) => v + prices[i], 0)
export const missions = [
  [
    'Make a sandwich',
    'Communication',
    'Utensils',
    'Two slices of bread, butter and cucumber on a plate. Help Pip work out what goes inside.',
  ],
  [
    'Lunch for ₹100',
    'Budgeting',
    'ShoppingBasket',
    'Order bread, butter (₹35) and cucumber (₹20) on the computer. A small loaf is ₹40 and a large one is ₹65.',
  ],
  [
    'One slice left',
    'Adaptability',
    'Cherry',
    'Make a second snack. This time use just one slice, jam and berries.',
  ],
  [
    'Save it for tomorrow',
    'Reasoning',
    'PackageCheck',
    'Open the loaf for today and keep the spare loaf sealed. Put the spare in the basket.',
  ],
  [
    'Pack for school',
    'Planning',
    'Backpack',
    'Pack the notebook and pencil case, keep the bottle in the side pocket and zip the bag. Leave the apple out.',
  ],
  [
    'A quiet evening',
    'Focus',
    'LampDesk',
    'Bring a book to the sofa, turn the reading lamp on and settle in for a read.',
  ],
]
export const loc = (s) => (s.x < 33 ? 'kitchen' : s.x < 64 ? 'lounge' : s.x < 81 ? 'study' : 'bedroom')
export function initial() {
  return {
    x: 46,
    spot: [0, 0.6],
    near: '',
    pose: 'stand',
    open: [],
    light: false,
    screen: false,
    items: Object.fromEntries(Object.entries(objects).map(([k, [, , at, x, y]]) => [k, { at, x, y }])),
    spread: '',
    scoop: '',
    cart: [],
    paid: false,
    dish: '',
    done: [],
    activity: '',
  }
}
const at = (s, obj, place) => s.items[obj]?.at === place
const has = (s, id) => s.open.includes(id)
const sandwich = (s) =>
  at(s, 'slice', 'plate') && at(s, 'top', 'plate') && s.spread === 'butter' && at(s, 'cucumber', 'plate')
const toast = (s) =>
  at(s, 'slice', 'plate') && s.spread === 'jam' && at(s, 'berries', 'plate') && !at(s, 'top', 'plate')
export function progress(s) {
  return [
    [
      ['Bread on plate', at(s, 'slice', 'plate')],
      ['Butter spread', s.spread === 'butter'],
      ['Cucumber added', at(s, 'cucumber', 'plate')],
      ['Sandwich stacked', sandwich(s)],
    ],
    [
      ['Loaf selected', s.cart.some((k) => ['small', 'large'].includes(k))],
      ['Butter & cucumber', s.cart.includes('butter') && s.cart.includes('cucumber')],
      ['Paid within ₹100', s.paid],
    ],
    [
      ['One slice', at(s, 'slice', 'plate') && !at(s, 'top', 'plate')],
      ['Jam spread', s.spread === 'jam'],
      ['Berries added', toast(s)],
    ],
    [
      ['Today’s packet open', has(s, 'bread')],
      ['Spare stored sealed', !has(s, 'spare') && at(s, 'spare', 'basket')],
    ],
    [
      ['Stationery packed', at(s, 'notebook', 'bag') && at(s, 'pencil', 'bag')],
      ['Bottle in side pocket', at(s, 'bottle', 'pocket')],
      ['Zipped without apple', !has(s, 'bag') && !at(s, 'apple', 'bag') && !at(s, 'apple', 'pocket')],
    ],
    [
      [
        'Book at sofa',
        at(s, 'book', 'sofa') ||
          (at(s, 'book', 'hand') && (s.near === 'sofa' || (s.near == null && Math.abs(s.x - 45) < 9))),
      ],
      ['Reading light', s.light],
      [
        'Reading at sofa',
        s.pose === 'read' && (s.near === 'sofa' || (s.near == null && Math.abs(s.x - 45) < 9)),
      ],
    ],
  ]
}
export const verbs = Object.keys(actions)
export const properAction = (a) =>
  a &&
  verbs.includes(a.kind) &&
  ['target', 'destination'].every((k) => typeof a[k] === 'string' && a[k].length <= 56)
const own = (o, k) => Object.hasOwn(o, k)
export function point(s, t) {
  if (own(places, t)) return places[t]
  if (own(rooms, t)) return [rooms[t], 85, 6]
  if (t === 'pocket') t = 'bag'
  const obj = s.items[t]
  if (!own(objects, t) || !obj || obj.at === 'hand') return [s.x, 85, 0]
  return own(objects, obj.at) || obj.at === 'pocket' ? point(s, obj.at) : [obj.x, obj.y, 0]
}
function moveItem(s, id, to) {
  if (!own(objects, id) || to === id) return false
  if (
    !['hand', 'plate', 'basket', 'bag', 'pocket', 'bread'].includes(to) &&
    !own(places, to) &&
    !own(rooms, to)
  )
    return false
  if ((to === 'bread' && !['top', 'slice'].includes(id)) || (to === 'pocket' && id !== 'bottle'))
    return false
  if (to === 'bag' && !has(s, 'bag')) return false
  const old = s.items[id].at
  if (['bag', 'bread'].includes(old) && !has(s, old)) return false
  for (let a = to; a;) {
    if (a === id) return false
    if (a === 'pocket') a = 'bag'
    else a = own(objects, a) ? s.items[a].at : null
  }
  let [x, y, w] = point(s, to)
  if (to === 'hand') {
    for (const o of Object.values(s.items))
      if (o.at === 'hand') Object.assign(o, { at: 'floor', x: s.x - 2.5, y: 86, spot: position(s) })
  } else if (to === 'floor') {
    x = s.x - 3
    y = 85
  } else if (w) {
    const taken = Object.values(s.items).filter((o) => o.at === to)
    const positions = Array.from({ length: 7 }, (_, i) => x + (w * (i - 3)) / 7).filter(
      (x) => to !== 'desk' || x < 71 || x > 76,
    )
    positions.sort(
      (a, b) =>
        Math.min(100, ...taken.map((o) => Math.abs(o.x - b))) -
        Math.min(100, ...taken.map((o) => Math.abs(o.x - a))),
    )
    x = taken.length ? positions[0] : x
  }
  s.items[id] = { at: to, x: Math.min(97, Math.max(3, x)), y }
  if (to === 'floor') {
    const [x, z] = position(s)
    s.items[id].spot = nearest([x + 0.5, z + 0.16])
  }
  if (id === 'slice' && to !== 'plate') s.spread = ''
  return true
}
// Only model-generated events enter here. This is a physical state validator and
// renderer contract. No player words are matched and no replies are authored here.
export function apply(s, a) {
  if (!properAction(a)) return null
  const { kind: k, target: t, destination: d } = a
  const n = structuredClone(s)
  let dest = t
  n.pose = 'work'
  n.activity = ''
  if (k === 'pose' || k === 'interact') {
    dest = d
    if (k === 'pose' && !poseNames.includes(t)) return null
    n.pose = k === 'pose' ? t : 'work'
    if (k === 'interact') n.activity = t
  } else if (k === 'walk') {
    n.pose = 'stand'
  } else if (k === 'open' || k === 'close') {
    if (!['bag', 'butter', 'jam', 'bread', 'spare'].includes(t)) return null
    n.open = n.open.filter((i) => i !== t)
    if (k === 'open') n.open.push(t)
  } else if (k === 'put' || k === 'carry') {
    const to = k === 'carry' ? 'hand' : d
    if (!moveItem(n, t, to)) return null
    dest = k === 'carry' || to === 'floor' ? t : to
    if (k === 'carry') n.pose = 'stand'
  } else if (k === 'scoop' || k === 'spread') {
    if (!['butter', 'jam'].includes(t) || !has(s, t)) return null
    if (k === 'spread') {
      if (!at(s, 'slice', 'plate')) return null
      dest = 'plate'
      n.spread = t
      n.scoop = ''
    } else n.scoop = t
  } else if (k === 'on' || k === 'off') {
    if (!['lamp', 'computer'].includes(t)) return null
    n[t === 'lamp' ? 'light' : 'screen'] = k === 'on'
  } else if (['buy', 'remove', 'pay'].includes(k)) {
    dest = 'computer'
    n.screen = true
    if (k === 'pay') {
      if (cost(n) > 100 || n.cart.length !== 3) return null
      n.paid = true
    } else {
      if (!own(prices, t)) return null
      n.cart = n.cart.filter(
        (v) =>
          v !== t && !(k === 'buy' && ['large', 'small'].includes(t) && ['large', 'small'].includes(v)),
      )
      if (k === 'buy') n.cart.push(t)
      n.paid = false
    }
  } else if (k === 'clear') {
    if (t === 'cart') {
      n.cart = []
      n.paid = false
      dest = 'computer'
    } else if (t === 'plate') {
      const clean = initial()
      for (const id of Object.keys(objects))
        if (at(s, id, 'plate') || ['slice', 'top'].includes(id)) n.items[id] = clean.items[id]
      n.spread = ''
      n.dish = ''
    } else return null
  } else if (k === 'finish') {
    dest = 'plate'
  }
  if (
    (k === 'walk' && !dest) ||
    (dest && !own(objects, dest) && !own(rooms, dest) && !own(places, dest) && dest !== 'pocket')
  )
    return null
  if (dest) {
    n.spot = stand(s, dest)
    n.near = objectBase(s, dest)
    n.x = rooms[roomAt(n.spot)]
  }
  const clean = !Object.keys(n.items).some(
    (i) => at(n, i, 'plate') && !['top', 'slice', 'cucumber', 'berries'].includes(i),
  )
  n.dish = clean ? (sandwich(n) ? 'sandwich' : toast(n) ? 'toast' : '') : ''
  if (k === 'finish' && (!n.dish || n.dish !== t)) return null
  progress(n).forEach((tasks, i) => {
    if ((i === 0 || i === 2) && !n.dish) return
    if (!n.done.includes(i) && tasks.every(([, ok]) => ok)) n.done.push(i)
  })
  return n
}
// Animate retrieval on the way to the destination without committing a second
// game action or adding a second turn to the history.
export function pickup(start, event) {
  const id = event.target
  if (event.kind !== 'put' || !own(objects, id) || at(start, id, 'hand')) return null
  const s = structuredClone(start)
  s.pose = 'stand'
  s.spot = stand(start, id)
  s.near = objectBase(start, id)
  s.x = rooms[roomAt(s.spot)]
  s.items[id].at = 'hand'
  if (['top', 'slice', 'berries', 'cucumber'].includes(id)) s.dish = ''
  return s
}
export function simulate(start, events) {
  const states = []
  for (const event of events) {
    const s = apply(states.at(-1) || start, event)
    if (!s) return null
    states.push(s)
  }
  return states
}
