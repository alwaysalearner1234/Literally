import './style.css'
import {
  createElement,
  createIcons,
  Volume2,
  VolumeX,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Award,
  Settings2,
  History,
  Undo2,
  Mic,
  ListChecks,
  LocateFixed,
  Plus,
  Minus,
  Maximize,
  Minimize,
  ChevronRight,
  X,
  Check,
  Utensils,
  ShoppingBasket,
  Cherry,
  PackageCheck,
  Backpack,
  LampDesk,
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Bookmark,
  MapPin,
  Menu,
  Compass,
  Share2,
  CheckCircle2,
  House,
  Map as FloorMap,
  PersonStanding,
  Sofa,
  BedDouble,
  Hand,
  Music2,
  RotateCw,
  CornerRightDown,
  MoveDiagonal,
} from 'lucide'
import { initial, simulate, progress, missions, loc, cost, pickup } from './game.js'
import {
  mount,
  display,
  go,
  isFollowing,
  nudge,
  halt,
  isReadyToMove,
  performMove,
  pauseScene,
  skipScene,
  stop,
} from './stage.js'
import { centres, position, roomAt } from './navigation.js'
import { rooms } from './game.js'
const icons = {
  Volume2,
  VolumeX,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Award,
  Settings2,
  History,
  Undo2,
  Mic,
  ListChecks,
  LocateFixed,
  Plus,
  Minus,
  Maximize,
  Minimize,
  ChevronRight,
  X,
  Check,
  Utensils,
  ShoppingBasket,
  Cherry,
  PackageCheck,
  Backpack,
  LampDesk,
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Bookmark,
  MapPin,
  Menu,
  Compass,
  Share2,
  CheckCircle2,
  House,
  Map: FloorMap,
  PersonStanding,
  Sofa,
  BedDouble,
  Hand,
  Music2,
  RotateCw,
  CornerRightDown,
  MoveDiagonal,
}
const icon = (k) => createElement(icons[k]).outerHTML
const $ = (q) => document.querySelector(q)
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
createIcons({ icons, nameAttr: 'data-icon' })
const key = 'literally.home.v2'
const field = $('#command'),
  game = $('#game'),
  modal = $('#modal')
let audio,
  rec,
  timeout,
  busy = false,
  replaying = false,
  paused = false,
  skip = false,
  clock = 0,
  loaded = false,
  lastActivity = Date.now(),
  manualWalk = 0
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
const db = {
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  roam: true,
  muted: false,
  mission: 0,
  turns: [],
  lessons: [],
  stamps: {},
  state: initial(),
  ...read(),
}
let state = db.state
if (!state.spot) state.spot = position(state)
const invited = Number(new URLSearchParams(location.search).get('mission')) - 1
if (missions[invited]) db.mission = invited
const last = () => db.turns.at(-1)
const motion = () => db.motion
function save() {
  db.state = state
  try {
    localStorage.setItem(key, JSON.stringify(db))
  } catch {
    notice('Storage is full. New progress will last until you close this tab.')
  }
}
function sound(up = false) {
  if (db.muted || !window.AudioContext) return
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      time = audio.currentTime
    osc.frequency.setValueAtTime(up ? 310 : 375, time)
    osc.frequency.exponentialRampToValueAtTime(up ? 630 : 200, time + 0.13)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(0.036, time + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(time + 0.17)
  } catch {}
}
function prefs() {
  document.body.classList.toggle('still', !motion())
  for (const key of ['motion', 'roam'])
    $('#moves [data-do="' + key + '"] span').textContent = db[key] ? 'On' : 'Off'
  $('.sound').innerHTML = icon(db.muted ? 'VolumeX' : 'Volume2') + 'Sound ' + (db.muted ? 'off' : 'on')
}
prefs()
function notice(t) {
  const el = $('#notice')
  el.hidden = false
  el.textContent = t
  clearTimeout(timeout)
  timeout = setTimeout(() => (el.hidden = true), 3400)
}
function sidebar(s = state) {
  const selected = db.mission
  const all = progress(s)
  const list = missions
    .map(([title, skill, ic, description], i) => {
      const complete = s.done.includes(i),
        selectedHere = i === selected
      return (
        '<div class="task ' +
        (selectedHere ? 'selected ' : '') +
        (complete ? 'done' : '') +
        '">' +
        '<button data-mission="' +
        i +
        '" aria-expanded="' +
        selectedHere +
        '">' +
        icon(complete ? 'CheckCircle2' : ic) +
        title +
        icon('ChevronRight') +
        '</button>' +
        (selectedHere
          ? '<div class="detail"><p>' +
            description +
            '</p><div class="parts">' +
            all[i]
              .map(
                ([text, ok]) =>
                  '<div class="' +
                  (complete || ok ? 'checked' : '') +
                  '"><i>' +
                  (complete || ok ? icon('Check') : '') +
                  '</i>' +
                  text +
                  '</div>',
              )
              .join('') +
            '</div><small>' +
            skill +
            '</small></div>'
          : '') +
        '</div>'
      )
    })
    .join('')
  $('#tally').textContent = s.done.length + '/' + missions.length
  $('#missions').innerHTML =
    '<div class="missionsTop"><h2>Missions</h2><span>' +
    s.done.length +
    ' / ' +
    missions.length +
    '</span></div><div class="tasklist">' +
    list +
    '</div><button class="free ' +
    (selected < 0 ? 'selected' : '') +
    '" data-mission="-1">' +
    icon('Compass') +
    'Free exploration</button>'
  $('#cart').hidden = !s.cart.length || loc(s) !== 'study' || (s.paid && db.mission !== 1)
  $('#cart').textContent =
    (s.paid ? 'Paid · ' : 'Cart · ') + s.cart.join(', ') + ' · ₹' + cost(s) + ' / ₹100'
}
function refresh(s = state) {
  sidebar(s)
  $('#undo').disabled = !db.turns.length || busy
  $('#line').innerHTML = last()
    ? '<b>Pip</b><span>' +
      escape(last().reply) +
      '</span>' +
      (last().lesson && !db.lessons.includes(last().lesson)
        ? '<button data-do="lesson" aria-label="Review lesson">' +
          icon('Bookmark') +
          '<span>Save lesson</span></button>'
        : '')
    : ''
}
function update() {
  const open = location.hash === '#home'
  if (!open && busy) {
    location.hash = 'home'
    return
  }
  if (!open && replaying) replayEnd()
  if (!open) {
    manualWalk++
    if (loaded) stop()
    rec?.stop()
    drawer(false)
  }
  modal.close()
  $('#landing').hidden = open
  game.hidden = !open
  document.body.classList.toggle('playing', open)
  if (open) {
    if (!loaded) {
      mount(walk)
      loaded = true
    }
    lastActivity = Date.now()
    display(state, true)
    refresh()
  } else if (!location.hash || location.hash === '#meet')
    window.scrollTo({ top: 0, behavior: 'instant' })
}
function ui(name, label, ic = '', c = 'btn') {
  return '<button class="' + c + '" data-do="' + name + '">' + (ic ? icon(ic) : '') + label + '</button>'
}
function dialog(title, body) {
  modal.innerHTML =
    '<div class="modalhead"><h2 id="dialogTitle">' +
    title +
    '</h2>' +
    ui('close', '<span class="sr">Close</span>', 'X', 'bare') +
    '</div>' +
    body
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function panel(name) {
  if (busy || replaying) return
  rec?.stop()
  const toggle = (key, label, val) =>
    ui(key, label + '<span>' + (val ? 'On' : 'Off') + '</span>', '', 'toggle')
  if (name === 'settings') {
    dialog(
      'Home settings',
      toggle('sound', 'Sound effects', !db.muted) +
        '<p>Tap the floor, choose a room or use the arrow keys to walk. Drag to look around. Missions are optional and can be completed in any order.</p>' +
        '<p>Only sending an instruction contacts a model. The current home, recent turns and your saved lessons go with it.' +
        (last() ? ' Last reply from ' + escape(last().source) + '.' : '') +
        '</p>' +
        '<div class="pair">' +
        ui('reset', 'Reset home', 'RotateCcw') +
        ui('share', 'Share mission', 'Share2') +
        '</div>' +
        ui('erase', 'Clear saved progress', '', 'link'),
    )
  } else if (name === 'journal') {
    const lessons = db.lessons
      .map(
        (l, i) =>
          '<div class="note"><span>' +
          escape(l) +
          '</span>' +
          ui('forget-' + i, '<span class="sr">Forget</span>', 'Trash2', 'bare') +
          '</div>',
      )
      .join('')
    dialog(
      'Pip’s notebook',
      '<p>When Pip proposes a lesson, you can save it for future conversations. Lessons stay on this device until you forget them.</p>' +
        (lessons || '<div class="blank">No lessons saved yet.</div>') +
        (last()?.lesson && !db.lessons.includes(last().lesson)
          ? ui('lesson', 'Review new lesson', 'Bookmark')
          : ''),
    )
  } else if (name === 'passport') {
    dialog(
      'Skills Passport',
      '<p>' +
        Object.keys(db.stamps).length +
        ' of ' +
        missions.length +
        ' missions completed. Replay a stamp to revisit the conversation behind it.</p>' +
        missions
          .map(
            ([t, s, ic], i) =>
              '<button class="stamp" ' +
              (db.stamps[i] ? 'data-do="stamp-' + i + '"' : 'disabled') +
              '>' +
              icon(ic) +
              '<span><b>' +
              s +
              '</b><small>' +
              t +
              '</small></span>' +
              (db.stamps[i] ? icon('Play') : '') +
              '</button>',
          )
          .join(''),
    )
  } else if (name === 'history') {
    dialog(
      'Conversation',
      db.turns.length
        ? ui('replay', 'Replay turns', 'Play') +
            db.turns
              .slice()
              .reverse()
              .map(
                (t) =>
                  '<div class="entry"><small>You</small><p>' +
                  escape(t.player) +
                  '</p><small>Pip</small><p>' +
                  escape(t.reply) +
                  '</p></div>',
              )
              .join('')
        : '<p>Your conversations with Pip will appear here. Replay uses the recorded turns without contacting a model.</p>',
    )
  } else if (name === 'lesson' && last()?.lesson) {
    dialog(
      'Keep this lesson?',
      '<p>Edit what Pip will remember for future conversations.</p><textarea maxlength="125" aria-label="Lesson">' +
        escape(last().lesson) +
        '</textarea>' +
        ui('save', 'Save lesson', 'Bookmark'),
    )
  } else if (name === 'erase' || name === 'reset') {
    const erase = name === 'erase'
    dialog(
      erase ? 'Clear saved progress?' : 'Reset the home?',
      '<p>' +
        (erase
          ? 'Remove this home, notebook, stamps and history from this browser?'
          : 'Put everything back where it started. Your notebook and earned stamps will stay with you.') +
        '</p>' +
        ui(erase ? 'wipe' : 'restart', erase ? 'Clear progress' : 'Reset home', 'RotateCcw'),
    )
  }
}
function setBusy(v) {
  busy = v
  field.readOnly = v
  for (const el of document.querySelectorAll(
    '.inputrow button, .tools button, #missions button, #rooms button, #gestures button',
  ))
    el.disabled = v
  $('#undo').disabled = busy || !db.turns.length
  game.classList.toggle('busy', v)
}
function error(message) {
  $('#line').innerHTML = '<span class="err">' + escape(message) + '</span>'
}
async function perform(before, event, next, isCurrent) {
  const via = pickup(before, event)
  if (via && motion() && !skip) {
    await go(before, via)
    if (!isCurrent()) return
    if (!skip) await wait(210)
    if (!isCurrent()) return
  }
  await go(via || before, next, skip)
}
async function submit() {
  if (busy || replaying || game.hidden) return
  const text = field.value.trim()
  if (!text) {
    field.focus()
    return
  }
  if (location.protocol === 'file:') {
    error('This file is a home preview. Open the server version to talk to Pip.')
    return
  }
  rec?.stop()
  const keyboard = document.activeElement === field
  const spot = halt()
  if (spot) state = { ...state, spot, x: rooms[roomAt(spot)], near: '', pose: 'stand' }
  drawer(false)
  setBusy(true)
  manualWalk++
  skip = false
  display(state, true)
  sound()
  $('#line').innerHTML = '<span class="pending">Waiting for Pip…</span>'
  const before = state
  try {
    const res = await fetch('/api/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(32000),
      body: JSON.stringify({
        text,
        state: before,
        mission: db.mission,
        lessons: db.lessons,
        recent: db.turns.slice(-5).map(({ player, reply }) => ({ player, pip: reply })),
      }),
    })
    const turn = await res.json()
    if (turn.error === 'missing_keys') {
      error(
        'Pip needs a connection. Add OPENAI_API_KEY or SARVAM_API_KEY to the server’s .env, then send again.',
      )
      return
    }
    if (res.status === 429) {
      error('Please wait a minute before sending again.')
      return
    }
    if (!res.ok || !Array.isArray(turn.actions) || !turn.reply) throw Error()
    const frames = simulate(before, turn.actions)
    if (!frames) throw Error()
    field.value = ''
    const record = { ...turn, player: text, before }
    let s = before
    for (const [i, next] of frames.entries()) {
      $('#line').innerHTML =
        '<span>Step ' + (i + 1) + ' of ' + frames.length + '</span>' + ui('skip', 'Skip', '', 'link')
      await perform(s, turn.actions[i], next, () => busy)
      sidebar(next)
      s = next
      if (!skip && motion()) await wait(360)
    }
    state = s
    if (!frames.length) display(s)
    db.turns.push(record)
    db.turns = db.turns.slice(-40)
    const newStamps = s.done.filter((i) => !before.done.includes(i))
    for (const i of newStamps) db.stamps[i] = db.turns.slice(-8)
    if (newStamps.length)
      notice('Mission complete · ' + newStamps.map((i) => missions[i][0]).join(' · '))
    save()
    refresh()
    sound(true)
  } catch {
    field.value = text
    state = before
    display(state)
    refresh()
    error(
      'No reply came through. Your instruction is still here. Check the connection or keys and send again.',
    )
  } finally {
    setBusy(false)
    lastActivity = Date.now()
    if (keyboard) field.focus()
  }
}

async function walk(spot) {
  if (busy || replaying || modal.open || game.hidden) return
  drawer(false)
  const id = ++manualWalk
  lastActivity = Date.now()
  const next = { ...state, x: rooms[roomAt(spot)], spot, near: '', pose: 'stand', activity: '' }
  await go(state, next)
  if (id !== manualWalk) return
  state = next
  sidebar()
  save()
}
function replayEnd() {
  clock++
  replaying = false
  $('#replay').hidden = true
  game.classList.remove('playingBack')
  display(state, true)
  refresh()
  lastActivity = Date.now()
}
async function replay(turns) {
  if (!turns?.length) return
  modal.close()
  drawer(false)
  ++manualWalk
  const id = ++clock
  replaying = true
  paused = false
  skip = false
  game.classList.add('playingBack')
  const bar = $('#replay')
  bar.hidden = false
  bar.innerHTML = ui('pause', 'Pause', 'Pause') + '<div></div>' + ui('stop', 'Exit', 'X')
  const delay = async (ms) => {
    while ((paused || ms > 0) && id === clock) {
      await wait(70)
      if (!paused) ms -= 70
    }
    return id === clock
  }
  for (const turn of turns) {
    let s = turn.before
    display(s, true)
    sidebar(s)
    $('#replay div').textContent = 'You · ' + turn.player
    if (!(await delay(920))) return
    for (const [i, n] of (simulate(s, turn.actions) || []).entries()) {
      await perform(s, turn.actions[i], n, () => id === clock)
      if (id !== clock) return
      s = n
      sidebar(s)
      if (!(await delay(340))) return
    }
    $('#replay div').textContent = 'Pip · ' + turn.reply
    if (!(await delay(2000))) return
  }
  replayEnd()
}
function voice() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Speech) {
    error('This browser doesn’t support dictation. Type an instruction instead.')
    return
  }
  if (rec) {
    rec.stop()
    return
  }
  const listener = (rec = new Speech())
  listener.lang = navigator.language || 'en-IN'
  listener.interimResults = true
  listener.onstart = () => {
    $('#mic').classList.add('recording')
    field.placeholder = 'Listening…'
  }
  listener.onresult = (e) => {
    if (!busy) field.value = e.results[0][0].transcript.slice(0, 640)
  }
  listener.onerror = () => error('Couldn’t hear you. Check microphone access or type instead.')
  listener.onend = () => {
    $('#mic').classList.remove('recording')
    field.placeholder = 'Talk to Pip…'
    rec = null
    if (!busy) field.focus()
  }
  try {
    listener.start()
  } catch {
    listener.onend()
  }
}
function undo() {
  if (!db.turns.length || busy || replaying) return
  state = db.turns.pop().before
  manualWalk++
  display(state, true)
  save()
  refresh()
}
async function handle(k) {
  if (k === 'close') return modal.close()
  if (k === 'hide') return drawer(false)
  if (k === 'skip') {
    skip = true
    skipScene()
    return
  }
  if (k === 'pause') {
    paused = !paused
    pauseScene(paused)
    $('[data-do="pause"]').innerHTML = paused ? icon('Play') + 'Play' : icon('Pause') + 'Pause'
    return
  }
  if (k === 'stop') return replayEnd()
  if (k === 'replay') return replay(db.turns)
  if (k.startsWith('stamp-')) return replay(db.stamps[Number(k.slice(6))])
  if (['lesson', 'reset', 'erase'].includes(k)) return panel(k)
  if (k === 'save') {
    const value = modal.querySelector('textarea').value.trim()
    if (!value) return
    db.lessons = [...new Set([...db.lessons, value])].slice(-16)
    last().lesson = ''
    modal.close()
    refresh()
    notice('Lesson saved')
  }
  if (k.startsWith('forget-')) {
    db.lessons.splice(Number(k.slice(7)), 1)
    panel('journal')
  }
  if (k === 'sound' || k === 'motion' || k === 'roam') {
    const property = k === 'sound' ? 'muted' : k
    db[property] = !db[property]
    prefs()
    if (modal.open) panel('settings')
  }
  if (k === 'wipe' || k === 'restart') {
    if (k === 'wipe') {
      db.lessons = []
      db.stamps = {}
    }
    modal.close()
    db.turns = []
    state = initial()
    db.mission = 0
    field.value = ''
    manualWalk++
    display(state, true)
    refresh()
  }
  if (k === 'share') {
    const url = new URL(location.href)
    url.search = ''
    url.hash = 'home'
    if (db.mission >= 0) url.searchParams.set('mission', db.mission + 1)
    if (url.protocol === 'file:')
      return dialog('Preview', '<p>Use the server version to share this mission.</p>')
    try {
      await navigator.clipboard.writeText(url.href)
      modal.close()
      notice('Mission link copied')
    } catch {
      dialog(
        'Mission link',
        '<input readonly aria-label="Mission link" value="' + escape(url.href) + '">',
      )
    }
  }
  save()
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button')
  if (!el || el.disabled) return
  const d = el.dataset
  if (d.play != null) {
    location.hash = 'home'
    sound(true)
    return
  }
  if (d.panel) panel(d.panel)
  if (d.tab) {
    for (const button of document.querySelectorAll('[data-tab]')) {
      const selected = button === el
      button.setAttribute('aria-current', selected)
      $('#' + button.dataset.tab).hidden = !selected
    }
  }
  if (el.id === 'overview') drawer(false)
  if (d.move && !busy && !replaying) {
    if (!isReadyToMove()) {
      notice('Wait for Pip to finish walking.')
      return
    }
    drawer(false)
    performMove(d.move)
  }

  if (d.mission != null && !replaying && !busy) {
    db.mission = Number(d.mission) === db.mission ? -1 : Number(d.mission)
    sidebar()
    save()
  }
  if (d.do) handle(d.do)
  if (el.classList.contains('sound')) handle('sound')
  if (el.classList.contains('expand')) {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      el.hidden = true
    }
  }
  if (el.id !== 'send') sound()
})
$('#undo').onclick = undo
$('#mic').onclick = voice
$('#teach').onsubmit = (e) => {
  e.preventDefault()
  submit()
}
function drawer(open) {
  $('#sidebar').inert = !open
  $('#scrim').hidden = !open
  $('.floatBar').inert = open
  $('#dock').inert = open
  $('#world').tabIndex = open ? -1 : 0
  if (open) {
    $('.sideBody').scrollTop = 0
    $('#sidebar [data-do="hide"]').focus({ preventScroll: true })
  } else if (game.classList.contains('drawer')) $('#showMissions').focus({ preventScroll: true })
  game.classList.toggle('drawer', open)
  $('#showMissions').setAttribute('aria-expanded', open)
}
$('#showMissions').onclick = () => drawer(!game.classList.contains('drawer'))
$('#scrim').onclick = () => drawer(false)
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close()
  }
}
for (const name of ['pointerdown', 'keydown', 'input'])
  document.addEventListener(name, () => (lastActivity = Date.now()), { passive: true })
document.addEventListener('keydown', (e) => {
  if (game.hidden || modal.open) return
  if (e.key === 'Escape') {
    if (game.classList.contains('drawer')) drawer(false)
    else if (!$('#leaveMap').hidden) $('#leaveMap').click()
    else if (replaying) replayEnd()
    else if (busy) handle('skip')
    else {
      drawer(false)
      field.blur()
    }
  }
  if (busy || replaying || field === document.activeElement) return
  if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey) {
    drawer(!game.classList.contains('drawer'))
    return
  }
  if (game.classList.contains('drawer')) return
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  if (Object.hasOwn(directions, e.key)) {
    e.preventDefault()
    if (!e.repeat || isReadyToMove()) nudge(...directions[e.key])
  }
  if (e.key === '/' && !e.ctrlKey) {
    e.preventDefault()
    field.focus()
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault()
    undo()
  }
})
// Ambient motion is cosmetic. It never generates dialogue or requests.
setInterval(() => {
  if (
    !db.roam ||
    !motion() ||
    busy ||
    rec ||
    replaying ||
    game.hidden ||
    modal.open ||
    document.hidden ||
    field.value ||
    !isFollowing() ||
    ['read', 'sit', 'sleep', 'rest'].includes(state.pose)
  )
    return
  if (Date.now() - lastActivity > 21000) {
    const options = Object.values(centres).filter((p) => roomAt(p) !== roomAt(position(state)))
    walk(options[Math.floor(Math.random() * options.length)])
  }
}, 3000)
if (!document.fullscreenEnabled) for (const el of document.querySelectorAll('.expand')) el.hidden = true
document.addEventListener('fullscreenchange', () => {
  for (const el of document.querySelectorAll('.expand'))
    el.innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize')
})
window.addEventListener('hashchange', update)
update()
