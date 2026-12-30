// The downloadable preview supplies the same art as local blob URLs.
const source = (path) => globalThis.offlineArt?.[path] || path
export const asset = (n) => source('/home/' + n + '.webp')
export const prop = (n) => source('/art/' + n + '.png')
