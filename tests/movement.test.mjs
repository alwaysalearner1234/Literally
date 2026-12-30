import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { track, visible, free, centres, targets, distance } from '../src/navigation.js'
import { stride, scale } from '../src/stride.js'
const destinations = { ...centres, ...targets, basket: [-9.39, 1.63], bag: [-2.31, 7.79] }
test('All rooms, object approaches and doors are connected without crossing furniture', () => {
  for (const [startName, a] of Object.entries(destinations)) {
    for (const [endName, b] of Object.entries(destinations)) {
      const path = track(a, b)
      const message = startName + ' to ' + endName
      assert.ok(distance(path.at(path.length), b) < 0.001, message)
      let prev = a
      for (let i = 0; i <= 150; i++) {
        const p = path.at((path.length * i) / 150)
        assert.ok(free(p) && visible(prev, p), message)
        prev = p
      }
    }
  }
})
test('The support foot stays planted throughout every stride, including around corners', () => {
  for (const dest of [centres.kitchen, centres.bedroom, targets.bed, targets.pantry, targets.stool]) {
    const walk = stride(centres.lounge, dest, 0.23, 0)
    const beats = Math.round(walk.travel / walk.interval)
    for (let k = 0; k < beats; k++) {
      let last
      for (let i = 1; i < 16; i++) {
        const p = walk.sample(walk.turn + (k + i / 16) * walk.interval)
        const f = p.feet.find((f) => !f.swing)
        const footprint = [
          p.p[0] + scale * (f.x * Math.cos(p.yaw) + f.z * Math.sin(p.yaw)),
          p.p[1] + scale * (-f.x * Math.sin(p.yaw) + f.z * Math.cos(p.yaw)),
        ]
        if (last) assert.ok(distance(last, footprint) < 1e-6)
        last = footprint
        assert.equal(f.y, 0.106)
        assert.ok(p.feet.find((f) => f.swing).y > 0.106)
      }
    }
    assert.ok(distance(walk.sample(walk.duration).p, dest) < 1e-6)
  }
})
test('Pip has a complete noncombat joint set within the Blender export budget', () => {
  const manifest = JSON.parse(readFileSync('art/pip.json', 'utf8'))
  const bytes = readFileSync(manifest.files.runtimeModel)
  const glb = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  const names = new Set(glb.nodes.map((n) => n.name))
  for (const name of [
    'Hips',
    'Head',
    'Knot',
    'Collar',
    ...['Left', 'Right'].flatMap((side) => ['Hand', 'Foot', 'Eye', 'Feel'].map((n) => side + n)),
  ])
    assert.ok(names.has('Rig' + name))
  assert.ok(bytes.length < manifest.budget.runtimeBytes)
  const tris = glb.meshes
    .flatMap((m) => m.primitives)
    .reduce((a, m) => a + glb.accessors[m.indices].count / 3, 0)
  assert.ok(tris <= manifest.budget.runtimeTriangles)
  assert.ok(glb.materials.length <= manifest.budget.materials)
})
