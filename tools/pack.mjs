import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const data = (file) => readFileSync('dist/' + file).toString('base64')
let page = readFileSync('dist/index.html', 'utf8')
const bundle = page.match(/<script .*?src="\/(assets\/[^"]+\.js)"><\/script>/)[1]
const style = page.match(/<link .*?href="\/(assets\/[^"]+\.css)">/)[1]
const js = readFileSync('dist/' + bundle, 'utf8')
const css = readFileSync('dist/' + style, 'utf8')
  .replace(/\/assets\/[\w.-]+\.woff2/g, (p) => 'data:font/woff2;base64,' + data(p.slice(1)))
  .replace(/url\(["']?\/home\/([\w-]+)\.webp["']?\)/g, 'var(--$1)')
const images = {}
for (const name of ['pip', 'cover', 'apartment']) {
  const path = 'home/' + name + '.webp'
  images['/' + path] = data(path)
}
const start =
  'window.offlineArt={};for(const [id,b64] of Object.entries(' +
  JSON.stringify(images) +
  ')){const src=URL.createObjectURL(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:id.endsWith(".webp")?"image/webp":"image/png"}));window.offlineArt[id]=src;if(id.includes("/home/"))document.documentElement.style.setProperty("--"+id.split("/").pop().split(".")[0],"url("+src+")")}'
const licenses = [
  '@fontsource-variable/manrope/LICENSE',
  '@fontsource/instrument-serif/LICENSE',
  'lucide/LICENSE',
  'three/LICENSE',
]
  .map((p) => readFileSync('node_modules/' + p, 'utf8'))
  .join('\n\n')
writeFileSync('dist/LICENSES.txt', licenses)
page = page
  .replace(/<link rel="preload".*?>/g, '')
  .replaceAll('/pip.svg', 'data:image/svg+xml;base64,' + data('pip.svg'))
  .replace(/src="(\/home\/[\w-]+\.webp)"/g, 'data-preview="$1"')
  .replace(/<link rel="stylesheet".*?>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module".*?<\/script>/,
    () =>
      '<script>' +
      start +
      '</script><script type="module">document.querySelectorAll("[data-preview]").forEach(el=>el.src=window.offlineArt[el.dataset.preview]);\n' +
      js.replaceAll('</script', '<\\/script') +
      '</script>',
  )
  .replace('</html>', () => '</html>\n<!--\n' + licenses.replaceAll('--', '- -') + '\n-->\n')
if (page.includes('/assets/') || !page.includes('window.offlineArt'))
  throw Error('Offline bundle has unresolved resources')
writeFileSync('Literally.html', page)
console.log('Self-contained home preview saved to Literally.html')
