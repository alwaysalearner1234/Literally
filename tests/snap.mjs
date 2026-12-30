import { chromium } from 'playwright-core'
import { preview } from 'vite'
const inst = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = inst.resolvedUrls.local[0]
console.log(url)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  page.on('pageerror', console.log)
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.goto(process.env.URL || url)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1250)
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1366, 768],
    [850, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(380)
    await page.screenshot({ path: 'qa/landing-' + width + '.png' })
  }
  await page.locator('[data-play]').first().click()
  await page.waitForSelector('#world[data-ready]')
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [850, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(550)
    await page.screenshot({ path: 'qa/home-' + width + '.png' })
  }
} finally {
  await browser.close()
  await inst.close()
}
