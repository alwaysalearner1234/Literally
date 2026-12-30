import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/turn.js'
import { initial } from '../src/game.js'
import { mockAnswer, openResult, testConfig } from './fixtures.mjs'

test('Vercel serves the game endpoint and only contacts a provider on valid instructions', async (t) => {
  Object.assign(process.env, testConfig)
  const provider = t.mock.method(globalThis, 'fetch', async () => openResult(mockAnswer()))
  const site = 'https://literally-eight.vercel.app'
  const send = (body, origin = site) =>
    handler.fetch(new Request(site + '/api/turn', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }))
  const valid = { state: initial(), text: 'Hello, Pip!' }
  assert.equal((await send({})).status, 400)
  assert.equal((await send(valid, 'https://elsewhere.example')).status, 403)
  assert.equal(provider.mock.callCount(), 0)
  const reply = await send(valid)
  assert.equal(reply.status, 200)
  assert.equal((await reply.json()).source, 'OpenAI')
  assert.equal(provider.mock.callCount(), 1)
})
