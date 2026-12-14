// Copia o aplicativo pronto (dist) para docs, a pasta que o GitHub Pages publica.
import { cpSync, rmSync, writeFileSync } from 'node:fs'

rmSync('docs', { recursive: true, force: true })
cpSync('dist', 'docs', { recursive: true })
writeFileSync('docs/.nojekyll', '') // publica os arquivos como estão, sem o GitHub processá-los
console.log('Pasta docs atualizada. Falta registrar (commit) e enviar (push).')
