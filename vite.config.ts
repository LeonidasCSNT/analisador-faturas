import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Trava de privacidade: o navegador só deixa a página falar com ela mesma.
// Nenhuma fatura pode ser enviada para outro endereço, nem por engano.
const POLITICA = [
  "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "worker-src 'self' blob:",
  "connect-src 'self' data: blob:", "img-src 'self' data: blob:", "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:", "form-action 'none'", "base-uri 'none'", "object-src 'none'",
].join('; ')

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'politica-de-seguranca',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLITICA }, injectTo: 'head-prepend' },
      ],
    },
  ],
  preview: { port: 4321 },
  test: { include: ['testes/**/*.test.ts'] },
})
