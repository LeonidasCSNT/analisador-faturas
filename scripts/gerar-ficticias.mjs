import { mkdirSync, writeFileSync } from 'node:fs'
import { exemplo } from './ficticias.mjs'

mkdirSync('public/exemplos', { recursive: true })
writeFileSync('public/exemplos/ficticia-exemplo.pdf', await exemplo())
console.log('public/exemplos/ficticia-exemplo.pdf criada')
