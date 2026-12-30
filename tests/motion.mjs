import { chromium } from 'playwright-core'
import { makeServer } from '../server.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('qa', { recursive: true })
const server = await makeServer(false, () => ({}))
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 675 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (r) => {
    if (r.url().includes('/api/')) errors.push(r.url())
  })
  await page.goto('http://127.0.0.1:' + server.address().port + '/#home')
  await page.waitForSelector('#world[data-ready]')
  const snap = async (name) => {
    await page.screenshot({ path: 'qa/anim-' + name + '.png' })
  }
  const menu = async (tab) => {
    await page.click('#showMissions')
    await page.click('[data-tab=' + tab + ']')
  }
  const state = async () => page.locator('#world').evaluate((el) => ({ ...el.dataset }))
  await page.click('.floatBar .expand')
  await page.waitForFunction(() => document.fullscreenElement !== null)
  await page.click('.floatBar .expand')
  await page.waitForFunction(() => !document.fullscreenElement)
  await menu('house')
  await page.click('[data-room=kitchen]')
  await page.waitForFunction(() => +document.querySelector('#world').dataset.x < -0.4)
  for (let i = 0; i < 7; i++) {
    await page.waitForTimeout(i === 3 ? 975 : 140)
    await snap('stride' + i)
  }
  await page.waitForSelector('#world[data-pose=stand]')
  console.log(await state())
  assert.ok(Math.abs(+(await state()).x + 7.5) < 0.05)
  for (const k of ['wave', 'jump', 'dance', 'bow', 'spin', 'stretch']) {
    await menu('moves')
    await page.click('[data-move=' + k + ']')
    await page.waitForSelector('#world[data-pose=' + k + ']')
    await page.waitForTimeout(k === 'jump' ? 260 : 620)
    await snap(k)
  }
  const initial = +(await state()).yaw
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(155, 320)
    await page.mouse.down()
    await page.mouse.move(803, 320, { steps: 22 })
    await page.mouse.up()
  }
  assert.ok(Math.abs(initial - Number((await state()).yaw)) > Math.PI * 2)
  await page.mouse.move(532, 211)
  await page.mouse.down()
  await page.mouse.move(532, 609, { steps: 15 })
  await page.mouse.up()
  await page.mouse.wheel(0, 1000)
  await page.waitForTimeout(250)
  await snap('high')
  await menu('house')
  await page.click('#follow')
  await page.click('[data-do=hide]')
  await page.keyboard.press('ArrowUp')
  await page.waitForSelector('#world[data-pose=walk]')
  await page.waitForSelector('#world[data-pose=stand]')
  await snap('end')
  const phone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  phone.on('request', (r) => {
    if (r.url().includes('/api/')) errors.push(r.url())
  })
  await phone.goto('http://127.0.0.1:' + server.address().port + '/#home')
  await phone.waitForSelector('#world[data-ready]')
  await phone.tap('#showMissions')
  await phone.tap('#overview')
  await phone.waitForTimeout(250)
  await phone.screenshot({ path: 'qa/3d-map-mobile.png' })
  await phone.touchscreen.tap(108, 515)
  await phone.waitForFunction(() => document.querySelector('#location').textContent === 'bedroom')
  await phone.tap('#leaveMap')
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.waitForTimeout(300)
  await phone.screenshot({ path: 'qa/3d-phone-landscape.png' })
  await phone.tap('#showMissions')
  await phone.tap('[data-tab=moves]')
  await phone.tap('[data-move=wave]')
  await phone.waitForSelector('#world[data-pose=wave]')
  await phone.close()
  assert.deepEqual(errors, [])
  console.log('Walk, full screen, orbit, all six gestures and local-only controls passed.')
} finally {
  await browser.close()
  server.close()
}
