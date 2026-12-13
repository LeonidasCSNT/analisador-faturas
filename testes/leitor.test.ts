import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import * as f from '../scripts/ficticias.mjs'
import { lerFatura } from '../src/nucleo/leitor'
import { paginaDeTexto } from '../src/nucleo/linhas'
import { resumir } from '../src/nucleo/parcelas'
import { paginasDoPdf } from '../src/nucleo/pdf'
import type { Fatura } from '../src/nucleo/tipos'

async function ler(gerar: () => Promise<Uint8Array>): Promise<Fatura> {
  const pdf = await getDocument({ data: await gerar(), standardFontDataUrl: 'node_modules/pdfjs-dist/standard_fonts/' }).promise
  return lerFatura(await paginasDoPdf(pdf as never))
}
const breve = (x: Fatura) =>
  x.lancamentos.map((l) => [l.data, l.descricao, l.valor, l.tipo, l.parcela ? `${l.parcela.atual}/${l.parcela.total}` : ''])
const VENCIMENTO = { dia: 10, mes: 1, ano: 2027 }

describe('modelos fictícios de cada jeito de organizar a fatura', () => {
  it('Nubank: mês por extenso e "Parcela 2/6"', async () => {
    const x = await ler(f.modeloNubank)
    expect(x).toMatchObject({ banco: 'Nubank', vencimento: VENCIMENTO, limiteTotal: 500000, naoReconhecidas: [] })
    expect(breve(x)).toEqual([
      ['05/12', 'Pagamento em 05 DEZ', -90000, 'pagamento', ''],
      ['06/12', 'Mercado Livre', 15020, 'compra', '2/6'],
      ['07/12', 'Supermercado Horizonte', 50000, 'compra', ''],
      ['08/12', 'Dl*Google Youtube', 2020, 'compra', ''],
      ['09/12', 'Loja Azul Claro', 40000, 'compra', '10/10'],
      ['12/12', 'Estorno de Supermercado Horizonte', -5000, 'estorno', ''],
    ])
    expect(x.total).toBe(102040)
  })

  it('Itaú: duas colunas, parcela colada e próximas faturas separadas', async () => {
    const x = await ler(f.modeloItau)
    expect(x).toMatchObject({ banco: 'Itaú', vencimento: VENCIMENTO, total: 110000, limiteTotal: 1200000, naoReconhecidas: [] })
    expect(breve(x)).toEqual([
      ['10/12', 'PAGAMENTO PIX', -80000, 'pagamento', ''],
      ['15/11', 'MERCADOLIVRE*LOJAX', 20000, 'compra', '2/6'],
      ['05/12', 'JB COMERCIO', 35000, 'compra', ''],
      ['06/12', 'CANTINHO DO SABOR', 5000, 'compra', ''],
      ['08/12', 'MOVEIS SERRA', 45000, 'compra', '8/12'],
      ['09/12', 'POSTO SERRANO', 5000, 'compra', ''],
    ])
    expect(x.futuras).toHaveLength(2)
    expect(x.lancamentos[2].categoria).toBe('mercado') // veio da classificação impressa pelo banco
    expect(resumir(x, false).diferenca).toBe(0)
  })

  it('Bradesco: parcela no meio, dólar antes do real e menos no fim', async () => {
    const x = await ler(f.modeloBradesco)
    expect(x).toMatchObject({ banco: 'Bradesco', vencimento: VENCIMENTO, total: 83000, limiteTotal: 600000, naoReconhecidas: [] })
    expect(x.lancamentos.map((l) => [l.valor, l.tipo, l.internacional])).toEqual([
      [-70000, 'pagamento', false], [12000, 'compra', false], [8000, 'compra', false],
      [55000, 'compra', true], [3000, 'encargo', false], [5000, 'compra', false],
    ])
    expect(x.lancamentos[1]).toMatchObject({ descricao: 'LOJA MODELO SAO PAULO', parcela: { atual: 3, total: 8 } })
    expect(x.lancamentos[4].contaNoLimite).toBe(false) // anuidade
    expect(resumir(x, false).diferenca).toBe(0)
  })

  it('Santander: parcela em coluna própria e real antes do dólar', async () => {
    const x = await ler(f.modeloSantander)
    expect(x).toMatchObject({ banco: 'Santander', vencimento: VENCIMENTO, total: 65500, limiteTotal: 400000, naoReconhecidas: [] })
    expect(breve(x)).toEqual([
      ['10/12', 'PAGAMENTO DE FATURA-INTERNET', -50000, 'pagamento', ''],
      ['11/10', 'CASA DOS MOVEIS', 30000, 'compra', '3/5'],
      ['12/12', 'RESTAURANTE SOL', 7500, 'compra', ''],
      ['13/12', 'BOOK STORE NY', 28000, 'compra', ''],
    ])
    expect(x.lancamentos[3].internacional).toBe(true)
  })

  it('Banco do Brasil: "PARC 03/10" e saldo anterior fora da conta', async () => {
    const x = await ler(f.modeloBB)
    expect(x).toMatchObject({ banco: 'Banco do Brasil', vencimento: VENCIMENTO, total: 41000, limiteTotal: 350000, naoReconhecidas: [] })
    expect(x.lancamentos.map((l) => [l.valor, l.tipo, l.parcela?.atual])).toEqual([
      [-60000, 'pagamento', undefined], [9000, 'compra', 3], [32000, 'compra', undefined],
    ])
  })

  it('Caixa: "02 DE 06" e letras C e D', async () => {
    const x = await ler(f.modeloCaixa)
    expect(x).toMatchObject({ banco: 'Caixa', vencimento: VENCIMENTO, total: 26500, limiteTotal: 250000, naoReconhecidas: [] })
    expect(x.lancamentos.map((l) => [l.valor, l.tipo, l.parcela?.total])).toEqual([
      [-45000, 'pagamento', undefined], [11500, 'compra', 6], [15000, 'compra', undefined],
    ])
  })
})

describe('fatura de exemplo, de ponta a ponta', () => {
  it('lê, soma e mostra o que não entendeu', async () => {
    const x = await ler(f.exemplo)
    expect(x).toMatchObject({ vencimento: VENCIMENTO, total: 210433, limiteTotal: 800000 })
    expect(x.lancamentos).toHaveLength(20)
    expect(x.futuras).toHaveLength(4)
    expect(x.naoReconhecidas).toHaveLength(1)
    expect(x.naoReconhecidas[0].palpite).toMatchObject({ data: '20/12', descricao: 'LOJA DA ESQUINA', valor: null })
    const r = resumir(x, false)
    expect(r.somaLida).toBe(207233)
    expect(r.diferenca).toBe(3200) // o valor que falta na linha não reconhecida
    expect(r.presoEmParceladas).toBe(517410)
  })
})

describe('casos difíceis', () => {
  const deTexto = (t: string) => lerFatura([paginaDeTexto(t)])
  it('guarda linhas com valor e sem data no meio da lista', () => {
    const x = deTexto('05/12  LOJA A  10,00\nTARIFA AVULSA  5,00\nTotal da fatura  15,00')
    expect(x.lancamentos).toHaveLength(1)
    expect(x.naoReconhecidas[0].palpite).toMatchObject({ descricao: 'TARIFA AVULSA', valor: 500 })
    expect(x.total).toBe(1500)
  })
  it('junta o valor que caiu na linha de baixo', () => {
    expect(deTexto('05/12  LOJA A 02/03\nR$ 10,00').lancamentos[0]).toMatchObject({ valor: 1000, parcela: { atual: 2, total: 3 } })
  })
  it('avisa sobre lançamentos iguais sem apagar nenhum', () => {
    const x = deTexto('05/12  LOJA A  10,00\n05/12  LOJA A  10,00')
    expect(x.lancamentos.map((l) => l.avisos.length)).toEqual([0, 1])
  })
  it('não confunde loja com pagamento', () => {
    const x = deTexto('05/12  PAG*LOJINHA  10,00\n06/12  PAGAMENTO EFETUADO  90,00')
    expect(x.lancamentos.map((l) => [l.tipo, l.valor])).toEqual([['compra', 1000], ['pagamento', -9000]])
  })
  it('devolve listas vazias quando não há nada para ler', () => {
    expect(deTexto('')).toMatchObject({ lancamentos: [], vencimento: null, total: null, limiteTotal: null })
  })
})
