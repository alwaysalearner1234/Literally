import { clamp, track, ease, mix, delta, lerp } from './navigation.js'
export const scale = 0.65
const pi = Math.PI
// Walk at a measured distance per step. The world-space support foot is stationary
// from heel strike to toe off, including the half steps at both ends.
export function stride(from, to, heading, endHeading) {
  const route = track(from, to)
  const length = route.length,
    count = Math.max(1, Math.round(length / 0.37)),
    step = length / count
  const forward = length > 0.001 ? route.yaw(0) : heading
  const pivot = delta(forward - heading),
    turn = Math.abs(pivot) * 0.116
  const arrive = length > 0.001 ? route.yaw(length) : heading
  const exit = delta(endHeading - arrive),
    settle = Math.abs(exit) * 0.14
  const interval = clamp(0.345 - length * 0.006, 0.255, 0.34) * clamp(Math.sqrt(step / 0.24), 0.45, 1)
  const travel = length > 0.015 ? (count + 1) * interval : 0
  const duration = turn + travel + settle
  function mark(n, sign) {
    const dist = clamp(n * step, 0, length),
      p = route.at(dist),
      a = route.yaw(dist)
    return { x: p[0] + sign * 0.13 * Math.cos(a), z: p[1] - sign * 0.13 * Math.sin(a), angle: a }
  }
  function sample(t) {
    if (t < turn || t >= turn + travel || !travel) {
      const start = t < turn
      const u = clamp(start ? t / turn : (t - turn - travel) / (settle || 0.001), 0, 1)
      const yaw = start ? heading + pivot * ease(u) : arrive + exit * ease(u)
      return {
        p: start ? from : to,
        yaw,
        beat: 0,
        amount: 0,
        pivot: Math.sin(u * pi) * (start ? pivot : exit),
        pivotT: u,
      }
    }
    const beat = (t - turn) / interval,
      n = Math.floor(beat),
      u = beat - n
    const phase =
      beat < 1 ? beat * beat * 0.5 : beat > count ? count - (count + 1 - beat) ** 2 * 0.5 : beat - 0.5
    const s = phase * step,
      p = route.at(s),
      yaw = route.yaw(s)
    const feet = [-1, 1].map((sign) => {
      const swing = sign === (n % 2 === 0 ? 1 : -1)
      const back = mark(swing ? n - 1 : n, sign)
      const next = swing ? mark(n + 1, sign) : back
      const a = swing ? ease(u) : 0,
        arc = swing ? Math.sin(u * pi) ** 1.4 : 0
      const dx = lerp(back.x, next.x, a) - p[0],
        dz = lerp(back.z, next.z, a) - p[1]
      return {
        x: (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / scale + sign * 0.024 * arc,
        z: (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / scale,
        y: 0.106 + 0.135 * arc,
        yaw: delta(back.angle + a * delta(next.angle - back.angle) - yaw),
        pitch: swing ? 0.41 * Math.sin(u * pi * 2) * arc : 0,
        swing,
      }
    })
    return {
      p,
      yaw,
      feet,
      beat,
      amount: Math.min(1, beat * 2, (count + 1 - beat) * 2, step / 0.28),
      pivot: 0,
    }
  }
  return { route, duration, sample, turn, travel, interval }
}
