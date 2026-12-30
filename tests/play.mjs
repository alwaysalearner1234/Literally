import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { makeServer } from '../server.mjs'
import { act, glmResult, mockAnswer, openResult, routes, testConfig } from './fixtures.mjs'
mkdirSync('qa', { recursive: true })
const network = [],
  browserCalls = [],
  faults = []
let config = testConfig,
  answer,
  mode = 'normal'
const server = await makeServer(
  false,
  () => config,
  async (url, init) => {
    network.push({ url, body: JSON.parse(init.body) })
    if (mode === 'down' || (mode === 'secondary' && url.includes('openai')))
      return new Response(null, { status: 502 })
    return url.includes('openai') ? openResult(answer) : glmResult(answer)
  },
)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(17000)
  page.on('pageerror', (e) => faults.push(e.message))
  page.on('request', (req) => {
    if (req.url().includes('/api/')) browserCalls.push(req.url())
  })
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('/api/')) faults.push(res.url())
  })
  const snap = async (name) => {
    await page.waitForTimeout(225)
    await page.screenshot({ path: 'qa/' + name + '.png' })
  }
  const click = (q) => page.locator(q).first().click()
  const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('literally.home.v2')))
  const send = async (text) => {
    const count = browserCalls.length
    await page.fill('#command', text)
    assert.equal(browserCalls.length, count)
    await page.press('#command', 'Enter')
    await page.waitForSelector('#line b, #line .err')
    assert.equal(browserCalls.length, count + 1)
  }
  const close = () => click('[data-do=close]')
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await click('nav a[href="#how"]')
  await snap('story')
  await click('nav a[href="#goal"]')
  await click('.goal [data-play]')
  await page.waitForSelector('#world[data-ready]')
  await page.waitForFunction(() => [...document.images].every((i) => i.naturalWidth > 0))
  assert.equal(await page.evaluate(() => window.scrollY), 0)
  assert.equal(await page.locator('#line').innerText(), '')
  assert.doesNotMatch(await page.locator('body').innerText(), /try saying|deterministic/i)
  for (const name of ['kitchen', 'lounge', 'study', 'bedroom']) {
    await click('#showMissions')
    await click('[data-room=' + name + ']')
    await snap(name + '-camera')
    assert.equal((await db()).state.x, { kitchen: 17, lounge: 48, study: 72, bedroom: 90 }[name])
  }
  await click('#showMissions')
  await click('#zoomIn')
  await click('#zoomOut')
  await click('#follow')
  await click('[data-do=hide]')
  const startPos = (await db()).state.spot
  await page.locator('#world').click({ position: { x: 510, y: 709 } })
  await page.waitForFunction(
    (p) =>
      JSON.stringify(JSON.parse(localStorage.getItem('literally.home.v2')).state.spot) !==
      JSON.stringify(p),
    startPos,
  )
  await page.keyboard.press('ArrowRight')
  await click('#showMissions')
  await click('[data-tab=missions]')
  await click('[data-mission="4"]')
  await click('.free')
  for (const name of ['journal', 'passport', 'settings', 'history']) {
    await click('[data-panel=' + name + ']')
    await close()
  }
  await click('[data-do=hide]')
  await page.fill('#command', '  ')
  await click('#send')
  assert.equal(browserCalls.length, 0)
  assert.equal(network.length, 0)
  config = {}
  await send('How do you like your new home?')
  assert.match(await page.innerText('#line'), /OPENAI_API_KEY/)
  assert.equal(network.length, 0)
  assert.ok((await page.inputValue('#command')).length > 0)
  await snap('setup')
  config = testConfig
  answer = mockAnswer(
    [act('walk', 'study'), act('pose', 'write', 'desk')],
    'Test response from the study.',
    'Label the envelope first.',
  )
  await send('Sit by the desk and write an address on an envelope.')
  assert.equal((await db()).state.pose, 'write')
  assert.equal(network.length, 1)
  await click('[data-do=lesson]')
  await click('[data-do=save]')
  assert.deepEqual((await db()).lessons, [answer.lesson])
  await click('#showMissions')
  await click('[data-panel=history]')
  await click('[data-do=replay]')
  await click('[data-do=pause]')
  await click('[data-do=stop]')
  assert.equal(network.length, 1)
  await click('#showMissions')
  await click('#undo')
  await click('[data-do=hide]')
  assert.equal((await db()).turns.length, 0)
  mode = 'secondary'
  answer = mockAnswer([], 'Just passing through.')
  await send('How are you?')
  assert.equal((await db()).turns[0].source, 'Sarvam GLM')
  assert.equal(network.length, 3)
  assert.deepEqual(JSON.parse(network.at(-1).body.messages[1].content).savedLessons, [
    'Label the envelope first.',
  ])
  mode = 'down'
  await send('Carry the apple to the table')
  assert.match(await page.innerText('#line'), /No reply/)
  assert.equal(await page.inputValue('#command'), 'Carry the apple to the table')
  assert.equal(network.length, 5)
  assert.equal((await db()).turns.length, 1)
  mode = 'normal'
  for (const [i, actions] of routes.entries()) {
    await click('#showMissions')
    await click('[data-mission="' + i + '"]')
    await click('[data-do=hide]')
    answer = mockAnswer(actions, 'Completed test mission ' + (i + 1) + '.')
    await send('Test ' + (i + 1))
    assert.ok((await db()).state.done.includes(i))
    await snap('mission-' + (i + 1))
  }
  await page.reload()
  await page.waitForSelector('#world[data-ready]')
  assert.equal((await db()).state.done.length, 6)
  await click('#showMissions')
  await click('[data-panel=passport]')
  await snap('stamps')
  await click('[data-do=stamp-0]')
  await page.keyboard.press('Escape')
  assert.equal(network.length, 11)
  assert.equal(browserCalls.length, 10)
  await page.setViewportSize({ width: 390, height: 844 })
  await click('#showMissions')
  await snap('drawer')
  await click('[data-tab=moves]')
  await click('[data-do=motion]')
  await click('[data-do=hide]')
  answer = mockAnswer([act('put', 'apple', 'desk'), act('pose', 'wave', 'study')], 'From the desk.')
  await page.fill('#command', 'Put the apple on your desk, then wave.')
  await click('#send')
  await page.waitForSelector('#world[data-held="apple"]')
  await snap('walk')
  await page.waitForSelector('#line b')
  assert.equal((await db()).state.items.apple.at, 'desk')
  await snap('phone')
  assert.equal(browserCalls.length, 11)
  assert.equal(network.length, 12)
  await click('#showMissions')
  await page.locator('#sidebar .brand').click()
  await page.waitForSelector('#landing')
  // Advance the idle clock past the first autonomous walk. No model is involved.
  const idle = await browser.newPage({ reducedMotion: 'no-preference' })
  idle.on('request', (r) => {
    if (r.url().includes('/api/')) browserCalls.push(r.url())
  })
  await idle.clock.install()
  await idle.goto(url + '/#home')
  await idle.waitForSelector('#world[data-ready]')
  await idle.clock.fastForward(25000)
  await idle.waitForSelector('#world[data-pose="walk"]')
  await idle.waitForSelector('#world[data-pose="stand"]')
  const moved = await idle.evaluate(() => JSON.parse(localStorage.getItem('literally.home.v2'))?.state.x)
  assert.ok(Number.isFinite(moved) && moved !== 46)
  assert.equal(network.length, 12)
  await idle.close()
  assert.equal(browserCalls.length, 11)
  assert.deepEqual(faults, [])
  console.log(
    'Desktop/mobile passed. 11 explicit sends, 11 browser API requests, 12 provider attempts including failures. All 6 missions, saved lesson, undo, replay, refresh and cross-room movement checked.',
  )
} finally {
  await browser.close()
  server.close()
}
