// Copia para public/recursos o que o leitor de PDF e de imagens precisa,
// para o aplicativo não buscar nada na internet.
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'

const destino = 'public/recursos'
mkdirSync(`${destino}/tesseract`, { recursive: true })
const copiar = (de, para) => { if (!existsSync(`${destino}/${para}`)) cpSync(de, `${destino}/${para}`, { recursive: true }) }

for (const pasta of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) copiar(`node_modules/pdfjs-dist/${pasta}`, `pdfjs/${pasta}`)
copiar('node_modules/tesseract.js/dist/worker.min.js', 'tesseract/worker.min.js')
for (const arquivo of readdirSync('node_modules/tesseract.js-core')) {
  if (/lstm\.wasm\.js$/.test(arquivo)) copiar(`node_modules/tesseract.js-core/${arquivo}`, `tesseract/${arquivo}`)
}
copiar('node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz', 'tesseract/por.traineddata.gz')
