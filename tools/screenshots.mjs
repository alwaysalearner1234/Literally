import { chromium } from 'playwright-core'
import { makeServer } from '../server.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
const server = await makeServer(false, () => ({}))
try {
  mkdirSync('docs/images', { recursive: true })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  page.on('request', (r) => {
    if (r.url().includes('/api/')) errors.push('Unexpected API request')
  })
  const capture = async (name) => {
    await page.waitForTimeout(450)
    await page.screenshot({ path: 'docs/images/' + name + '.jpg', type: 'jpeg', quality: 92 })
    console.log('Captured', name)
  }
  const menu = async (tab) => {
    await page.click('#showMissions')
    await page.click('[data-tab=' + tab + ']')
  }
  await page.goto('http://127.0.0.1:' + server.address().port + '/')
  await page.evaluate(() => document.fonts.ready)
  await capture('welcome')
  await page.locator('[data-play]').first().click()
  await page.waitForSelector('#world[data-ready]')
  await capture('lounge')
  await menu('missions')
  await capture('missions')
  await page.click('[data-tab=house]')
  await page.click('#overview')
  await capture('house')
  await page.click('#leaveMap')
  await menu('house')
  await page.click('[data-room=kitchen]')
  await page.waitForFunction(() => document.querySelector('#location').textContent === 'kitchen')
  await page.waitForSelector('#world[data-pose=stand]')
  await menu('moves')
  await page.click('[data-move=wave]')
  await page.waitForSelector('#world[data-pose=wave]')
  await capture('kitchen')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
