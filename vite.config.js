import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))
const src = path.resolve(root, 'src')
const partialsDir = path.resolve(src, 'partials')

const PAGES = ['index', 'articles', 'article', 'article-2', 'tests', 'test', 'about', 'styleguide']

// <!-- @header current="articles" --> and <!-- @footer --> are replaced with
// src/partials/header.html and footer.html; current marks the section the page belongs to
function partials() {
  return {
    name: 'partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<!--\s*@(\w+)(?:\s+current="([^"]*)")?\s*-->\n?/g, (_, name, current) => {
          let part = readFileSync(path.resolve(partialsDir, `${name}.html`), 'utf8')
          if (current) part = part.replace(`href="${current}.html">`, `href="${current}.html" aria-current="page">`)
          return part
        })
      }
    },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(partialsDir)) server.ws.send({ type: 'full-reload' })
    }
  }
}

export default defineConfig({
  root: src,
  base: './',
  plugins: [partials()],
  build: {
    outDir: path.resolve(root, 'docs'),
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(PAGES.map((page) => [page, path.resolve(src, `${page}.html`)]))
    }
  },
  server: {
    open: true
  }
})
