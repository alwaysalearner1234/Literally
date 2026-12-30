import { chromium } from 'playwright-core'
import { makeServer } from '../server.mjs'
import { mkdirSync } from 'node:fs'
mkdirSync('qa', { recursive: true })
const server = await makeServer(false, () => ({}))
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 820 }, reducedMotion: 'reduce' })
  p.on('pageerror', (e) => console.log(e))
  p.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 400))
  })
  await p.goto('http://127.0.0.1:' + server.address().port + '/#home')
  await p.locator('#world[data-ready]').waitFor({ timeout: 17000 })
  const snap = async (name) => {
    await p.waitForTimeout(350)
    await p.screenshot({ path: 'qa/3d-' + name + '.png' })
  }
  await snap('start')
  await p.click('#showMissions')
  await snap('menu')
  await p.click('#overview')
  await snap('overview')
  await p.click('#leaveMap')
  await p.click('#showMissions')
  for (const name of ['kitchen', 'bedroom', 'study', 'lounge']) {
    await p.click('[data-room=' + name + ']')
    await snap(name)
    await p.click('#showMissions')
  }
  await p.keyboard.press('Escape')
  for (let i = 1; i <= 4; i++) {
    await p.mouse.move(635, 415)
    await p.mouse.down()
    await p.mouse.move(905, 415, { steps: 5 })
    await p.mouse.up()
    await snap('rotate' + i)
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('mobile')
} finally {
  await b.close()
  server.close()
}
