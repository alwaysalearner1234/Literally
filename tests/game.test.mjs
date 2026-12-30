import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, apply, simulate, pickup, loc, cost } from '../src/game.js'
import { respond } from '../src/alien.mjs'
import { routes, act, openResult, glmResult, mockAnswer, testConfig } from './fixtures.mjs'
const body = { text: 'Go see the stars', state: initial() }
test('Each mission is possible in a fresh home or in any order in a shared home', () => {
  for (const order of [
    [0, 1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1, 0],
  ]) {
    let s = initial()
    for (const i of order) {
      assert.ok(simulate(initial(), routes[i]).at(-1).done.includes(i))
      s = simulate(s, routes[i]).at(-1)
      assert.ok(s.done.includes(i))
      if (i === 0) assert.equal(s.dish, 'sandwich')
      if (i === 2) assert.equal(s.dish, 'toast')
    }
    assert.equal(cost(s), 95)
    assert.deepEqual(s.done, order)
  }
})
test('A cross-room transfer fetches the object first and keeps the original state intact', () => {
  const s = initial(),
    event = act('put', 'bottle', 'bed')
  const via = pickup(s, event)
  assert.equal(loc(via), 'study')
  assert.equal(via.items.bottle.at, 'hand')
  const next = apply(s, event)
  assert.equal(next.items.bottle.at, 'bed')
  assert.equal(loc(next), 'bedroom')
  assert.deepEqual(s, initial())
  const steps = simulate(s, [
    act('carry', 'apple'),
    act('walk', 'kitchen'),
    act('put', 'apple', 'counter'),
  ])
  assert.equal(steps[1].items.apple.at, 'hand')
  assert.equal(steps[2].items.apple.at, 'counter')
})
test('Invalid events, closed bags, cycles and overspending cannot produce a completed task', () => {
  const s = initial()
  for (const a of [
    act('teleport'),
    act('walk', 'unknown'),
    act('pose', 'fake'),
    act('pose', 'read', 'void'),
    act('pay'),
    act('put', 'notebook', 'bag'),
    act('finish', 'sandwich'),
    act('put', 'slice', 'plate'),
  ])
    assert.equal(apply(s, a), null)
  assert.equal(
    simulate(s, [act('open', 'bag'), act('put', 'basket', 'bag'), act('put', 'bag', 'basket')]),
    null,
  )
  assert.equal(simulate(s, [act('buy', 'large'), ...routes[1].slice(1)]), null)
})
test('No model call on empty submissions, missing credentials or invalid state', async () => {
  let n = 0
  const request = () => {
    n++
  }
  assert.deepEqual(await respond(body, {}, request), { error: 'missing_keys' })
  await assert.rejects(respond({ ...body, text: '  ' }, testConfig, request))
  const bad = initial()
  bad.items.plate.at = 'plate'
  await assert.rejects(respond({ ...body, state: bad }, testConfig, request))
  assert.equal(n, 0)
})
test('OpenAI is first and receives recent conversations and saved lessons', async () => {
  let n = 0
  const original = mockAnswer([act('walk', 'bedroom')])
  const result = await respond(
    { ...body, lessons: ['Use a plate.'], recent: [{ player: 'hello', pip: 'hi' }] },
    testConfig,
    async (url, init) => {
      n++
      assert.match(url, /api\.openai\.com/)
      assert.equal(init.headers.authorization, 'Bearer test-openai')
      const req = JSON.parse(init.body)
      assert.equal(req.store, false)
      const context = JSON.parse(req.input)
      assert.deepEqual(context.savedLessons, ['Use a plate.'])
      assert.equal(context.recent.length, 1)
      return openResult(original)
    },
  )
  assert.equal(n, 1)
  assert.deepEqual(result, { ...original, source: 'OpenAI' })
})
test('Timeout, response errors, malformed answers and invalid actions fail over only to Sarvam GLM', async () => {
  for (const fail of [
    () => {
      throw Error('timeout')
    },
    () => new Response(null, { status: 502 }),
    () => Response.json({}),
    () => openResult(mockAnswer([act('walk', 'void')])),
  ]) {
    const calls = []
    const result = await respond(body, testConfig, async (url, init) => {
      calls.push(url)
      if (calls.length === 1) return fail()
      assert.match(url, /api\.sarvam\.ai/)
      assert.equal(init.headers['api-subscription-key'], 'test-glm')
      assert.equal(JSON.parse(init.body).model, 'glm5.3')
      return glmResult(mockAnswer())
    })
    assert.equal(calls.length, 2)
    assert.equal(result.source, 'Sarvam GLM')
  }
})
test('No substitute for two failed model calls, Sarvam works on its own', async () => {
  let n = 0
  assert.deepEqual(
    await respond(body, testConfig, async () => {
      n++
      return Response.json({})
    }),
    { error: 'unavailable' },
  )
  assert.equal(n, 2)
  const turn = await respond(body, { SARVAM_API_KEY: 'test-only' }, async () => glmResult(mockAnswer()))
  assert.equal(turn.source, 'Sarvam GLM')
})
