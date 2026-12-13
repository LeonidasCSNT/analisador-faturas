// Abre o aplicativo pronto (dist) no Microsoft Edge, usa como uma pessoa usaria e tira as capturas de tela.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { EXEMPLO } from '../scripts/ficticias.mjs'

mkdirSync('capturas', { recursive: true })
const servidor = await preview({ preview: { port: 4399, strictPort: true } })
const endereco = 'http://localhost:4399/'
const navegador = await chromium.launch({ channel: 'msedge' })
const foraDoAparelho = []
const problemas = []

async function abrir(largura, altura) {
  const contexto = await navegador.newContext({ viewport: { width: largura, height: altura }, locale: 'pt-BR' })
  const pagina = await contexto.newPage()
  pagina.on('request', (r) => { if (!/^(http:\/\/localhost:4399|data:|blob:)/.test(r.url())) foraDoAparelho.push(r.url()) })
  pagina.on('pageerror', (e) => problemas.push(String(e)))
  pagina.on('console', (m) => { if (m.type() === 'error' && !/^Estimating resolution/.test(m.text())) problemas.push(m.text()) })
  await pagina.goto(endereco)
  return pagina
}
const texto = async (p) => (await p.locator('main').innerText()).replace(/ /g, ' ')
async function semRolagemLateral(p, onde) {
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.equal(sobra, 0, `rolagem lateral em ${onde}`)
}
const passo = (t) => console.log(`ok  ${t}`)

try {
  for (const [nome, l, a] of [['computador', 1280, 800], ['celular', 375, 812]]) {
    const p = await abrir(l, a)
    await semRolagemLateral(p, `${nome}, início`)
    await p.screenshot({ path: `capturas/${nome}-1-inicio.png` })
    await p.getByRole('button', { name: 'Ver um exemplo' }).click()
    await p.getByRole('heading', { name: /A fatura de janeiro/ }).waitFor()
    const t = await texto(p)
    for (const esperado of ['R$ 2.104,33', 'R$ 5.174,10', '65%', 'Faltam 7 parcelas', 'agosto de 2027', 'LOJA DA ESQUINA', 'R$ 32,00']) {
      assert.ok(t.includes(esperado), `${nome}: faltou "${esperado}"`)
    }
    await semRolagemLateral(p, `${nome}, resultado`)
    await p.screenshot({ path: `capturas/${nome}-2-resumo.png` })
    await p.screenshot({ path: `capturas/${nome}-3-inteira.png`, fullPage: true })
    passo(`${nome}: exemplo lido e mostrado`)

    // Completar a linha sem valor faz a soma bater com a fatura.
    await p.getByRole('button', { name: 'Completar' }).click()
    await p.getByRole('button', { name: 'Salvar' }).click()
    await p.getByText('Escreva o valor, por exemplo 120,50.').waitFor()
    await p.getByLabel('Valor (R$)').fill('32,00')
    await p.screenshot({ path: `capturas/${nome}-4-corrigir.png` })
    await p.getByRole('button', { name: 'Salvar' }).click()
    await p.getByRole('heading', { name: 'A leitura bate com o total da fatura' }).waitFor()
    passo(`${nome}: linha não reconhecida completada`)

    // Corrigir categoria
    await p.locator('.categorias summary', { hasText: 'Sem categoria' }).click()
    await p.getByLabel('Categoria de ZXQ COMERCIO LTDA').selectOption('mercado')
    await p.getByText('ZXQ COMERCIO LTDA foi para Mercado.').waitFor()
    await p.locator('.categorias summary', { hasText: 'Mercado' }).click()
    assert.match(await texto(p), /R\$ 496,25/)
    // 412,35 de 2.104,33 = 19,6%; a parcela de 289,90 = 13,8%
    assert.match(await p.locator('.categorias li', { hasText: 'SUPERMERCADO BOM VIZINHO' }).innerText(), /19,6% da fatura/)
    assert.match(await p.locator('.carnes li', { hasText: 'MAGAZINE ESTRELA' }).innerText(), /13,8% da fatura/)
    await p.locator('.carnes').screenshot({ path: `capturas/${nome}-7-parceladas.png` })
    await semRolagemLateral(p, `${nome}, categoria aberta`)
    await p.locator('.categorias').screenshot({ path: `capturas/${nome}-5-categorias.png` })
    passo(`${nome}: categoria corrigida`)

    // Pagar a fatura e mudar o limite
    await p.getByLabel('Já paguei esta fatura inteira').check()
    assert.match(await texto(p), /R\$ 4\.349,30/)
    await p.getByLabel('Limite total do cartão').fill('10.000')
    await p.getByLabel('Limite total do cartão').press('Enter')
    assert.match(await texto(p), /R\$ 5\.650,70/)
    passo(`${nome}: fatura paga e limite mudado`)

    // Guardar só quando a pessoa pede
    assert.equal(await p.evaluate(() => localStorage.length), 0)
    await p.getByLabel(/Lembrar desta fatura/).check()
    assert.equal(await p.evaluate(() => localStorage.length), 1)
    await p.getByRole('button', { name: 'Apagar tudo deste aparelho' }).click()
    assert.equal(await p.evaluate(() => localStorage.length), 0)
    passo(`${nome}: nada fica guardado sem pedido`)
    await p.context().close()
  }

  // Foto: folha inventada, levemente torta e com fundo cinza.
  const molde = await abrir(1100, 1500)
  const linhas = [...EXEMPLO.compras.slice(0, 6), ...EXEMPLO.parceladas, EXEMPLO.outros[3]]
  await molde.setContent(`<body style="margin:0;background:#8a8578"><div style="margin:60px;padding:50px;background:#f4f2ec;transform:rotate(0.8deg);font:22px Arial;color:#222">
    <h2>Banco Exemplo</h2><p>Vencimento 10/01/2027</p><p>Limite total R$ 8.000,00</p><p>Total da fatura R$ 1.672,15</p><h3>Compras</h3>
    <table style="width:100%;font-size:22px;border-spacing:0 8px">${linhas.map(([d, n, v]) => `<tr><td>${d}</td><td>${n}</td><td align=right>${v}</td></tr>`).join('')}</table></div>`)
  const foto = await molde.screenshot({ type: 'jpeg', quality: 80 })
  const p = await abrir(375, 812)
  await p.locator('input[type=file]').setInputFiles({ name: 'foto.jpg', mimeType: 'image/jpeg', buffer: foto })
  await p.getByRole('heading', { name: /fatura/i }).filter({ hasText: 'R$' }).waitFor({ timeout: 90000 })
  const lido = await p.locator('pre').textContent()
  console.log(lido)
  const t = await texto(p)
  assert.match(t, /A leitura bate com o total da fatura/)
  assert.ok(t.includes('R$ 5.174,10'))
  await p.screenshot({ path: 'capturas/celular-6-foto.png' })
  passo('foto: lida no próprio aparelho')

  // Arquivo errado
  const q = await abrir(375, 812)
  await q.locator('input[type=file]').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') })
  await q.getByText(/não é PDF nem foto/).waitFor()
  passo('arquivo errado: mensagem clara')

  assert.deepEqual(foraDoAparelho, [], 'houve pedido para fora do aparelho')
  passo('nenhum pedido para fora do aparelho')
  assert.deepEqual(problemas, [], 'erros no navegador')
} finally {
  await navegador.close()
  await servidor.close()
}
