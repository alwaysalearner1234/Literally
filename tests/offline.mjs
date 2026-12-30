import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('qa', { recursive: true })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (req) => {
    if (req.url().startsWith('http')) errors.push(req.url())
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await p.goto(pathToFileURL('Literally.html').href)
  await p.evaluate(() => document.fonts.ready)
  assert.match(await p.locator('.cover').evaluate((el) => getComputedStyle(el).backgroundImage), /blob:/)
  await p.locator('[data-play]').first().click()
  await p.locator('#world[data-ready]').waitFor()
  await p.waitForFunction(() => [...document.images].every((i) => i.naturalWidth > 0), null, {
    timeout: 4000,
  })
  assert.ok(await p.locator('#world').evaluate((el) => el.width >= 1440 && el.dataset.pose === 'stand'))
  await p.screenshot({ path: 'qa/offline.png' })
  await p.fill('#command', 'Do you like Earth?')
  await p.press('#command', 'Enter')
  assert.match(await p.locator('#line').innerText(), /preview/)
  assert.deepEqual(errors, [])
  console.log('Preview rendered from file, no network traffic or canned replies.')
} finally {
  await b.close()
}
