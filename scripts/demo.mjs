// Package the seeded public storefront. No server or .env files are included.
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync } from 'node:fs'
const media = (name, type = 'image/webp') =>
  'data:' + type + ';base64,' + read('public/' + name).toString('base64')
const art = Object.fromEntries(
  ['pinwheel', 'travel', 'decor', 'home', 'plant'].map((n) => [n, media(n + '.webp')]),
)
const entry = `
import {createRoot} from 'react-dom/client'
import Store from './components/Store'
import products from './lib/products.json'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/manrope'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/playfair-display/wght-italic.css'
import './app/base.css'
import './app/shop.css'
import './app/cinema.css'
createRoot(document.getElementById('shop')).render(<Store products={products}/>)
`
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'tsx' },
  bundle: true,
  write: false,
  outdir: 'offline',
  jsx: 'automatic',
  minify: true,
  legalComments: 'inline',
  loader: { '.woff2': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'offline',
      setup(api) {
        api.onLoad(
          { filter: /[\\/](ShopUI|PrintStory|Store|Studio|studio|product-models)\.tsx?$/ },
          ({ path }) => ({
            loader: path.endsWith('tsx') ? 'tsx' : 'ts',
            contents: read(path, 'utf8')
              .replace('href="/"', 'href="#home"')
              .replaceAll('/mark.svg', media('mark.svg', 'image/svg+xml'))
              .replace('/print.webp', media('print.webp'))
              .replace('/print.mp4', media('print.mp4', 'video/mp4'))
              .replace(/\/models\/[a-z0-9-]+\.(?:webp|glb)/g, (p) =>
                media(p.slice(1), p.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp'),
              )
              .replace('/studio.glb', media('studio.glb', 'model/gltf-binary'))
              .replace("'/' + art + '.webp'", '(' + JSON.stringify(art) + ')[art]')
              .replace('<a href="/admin">Admin sign in</a>', '<span>Catalogue preview</span>'),
          }),
        )
      },
    },
  ],
})
const get = (ext) => outputFiles.find((x) => x.path.endsWith(ext)).text
const fonts = ['manrope', 'dm-sans', 'playfair-display']
  .map((n) => read('node_modules/@fontsource-variable/' + n + '/LICENSE', 'utf8'))
  .join('\n')
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IMBUE Creations | Shape Your Ideas</title><style>' +
  get('.css') +
  '</style></head><body><div id="shop"></div><script>' +
  get('.js').replace(/<\/script/gi, '<\\\\/script') +
  '</script><!--' +
  (
    fonts +
    read('public/react-bits-license.txt', 'utf8') +
    read('artwork/sources/LICENSE', 'utf8')
  ).replaceAll('--', '—') +
  '--></body></html>'
writeFileSync('IMBUE-Demo.html', html)
