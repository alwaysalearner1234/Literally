// Best-effort per running instance, shared by the local and hosted handlers.
const limits = new Map()
export function tooMany(ip) {
  const now = Date.now()
  for (const [k, v] of limits) if (v.end < now) limits.delete(k)
  if (!limits.has(ip)) limits.set(ip, { end: now + 60000, count: 0 })
  return ++limits.get(ip).count > 36
}
