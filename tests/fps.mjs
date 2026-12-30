import { makeServer } from '../server.mjs'
import { chromium } from 'playwright-core'
const server = await makeServer(false, () => ({}))
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto('http://127.0.0.1:' + server.address().port + '/#home')
  await page.waitForSelector('#world[data-ready]')
  await page.waitForTimeout(1250)
  await page.click('#showMissions')
  await page.click('[data-room=kitchen]')
  console.log(
    await page.evaluate(
      () =>
        new Promise((r) => {
          const frames = [],
            start = performance.now()
          function frame(t) {
            frames.push(t)
            if (t - start < 6200) requestAnimationFrame(frame)
            else {
              const d = frames
                .slice(1)
                .map((v, i) => v - frames[i])
                .sort((a, b) => a - b)
              r({
                median: d[Math.floor(d.length * 0.5)],
                p95: d[Math.floor(d.length * 0.95)],
                fps: (frames.length * 1000) / (t - start),
                scene: { ...document.querySelector('#world').dataset },
              })
            }
          }
          requestAnimationFrame(frame)
        }),
    ),
  )
} finally {
  await browser.close()
  server.close()
}
