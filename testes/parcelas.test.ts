import { describe, expect, it } from 'vitest'
import { sugerirCategoria } from '../src/nucleo/categorias'
import { criarLancamento } from '../src/nucleo/leitor'
import { resumir } from '../src/nucleo/parcelas'
import type { Fatura, Lancamento } from '../src/nucleo/tipos'

const l = (descricao: string, valor: number, atual = 0, total = 0): Lancamento =>
  criarLancamento({ data: '05/12', descricao, valor, origem: '', parcela: total ? { atual, total } : null })
const fatura = (lancamentos: Lancamento[], resto: Partial<Fatura> = {}): Fatura => ({
  banco: null, vencimento: { dia: 10, mes: 12, ano: 2026 }, total: null, limiteTotal: 500000,
  lancamentos, naoReconhecidas: [], futuras: [], textoLido: [], ...resto,
})

describe('limite preso em compras parceladas', () => {
  // Compra de R$ 600 em 6 vezes, na 2ª parcela; compra de R$ 100 à vista.
  const base = fatura([l('LOJA A', 10000, 2, 6), l('LOJA B', 10000)])

  it('antes de pagar, conta a parcela desta fatura e as que faltam', () => {
    const r = resumir(base, false)
    expect(r.parceladas[0]).toMatchObject({ faltam: 4, preso: 50000, ultimaCobranca: { dia: 10, mes: 4, ano: 2027 } })
    expect(r).toMatchObject({ presoEmParceladas: 50000, presoNoFuturo: 40000, outrasDestaFatura: 10000, livre: 440000 })
    expect(r.meses.map((m) => m.liberado)).toEqual([10000, 10000, 10000, 10000, 10000])
    expect(r.meses[0].vencimento).toEqual({ dia: 10, mes: 12, ano: 2026 })
  })
  it('depois de pagar, sobram só as futuras', () => {
    const r = resumir(base, true)
    expect(r).toMatchObject({ presoEmParceladas: 40000, outrasDestaFatura: 0, livre: 460000 })
    expect(r.meses).toHaveLength(4)
    expect(r.meses[0].vencimento).toEqual({ dia: 10, mes: 1, ano: 2027 })
  })
  it('mostra meses com valores diferentes e termina em zero', () => {
    const r = resumir(fatura([l('AA', 10000, 1, 3), l('BB', 5000, 5, 5), l('CC', 2000, 2, 3)]), false)
    expect(r.meses.map((m) => [m.liberado, m.aindaPreso, m.terminam])).toEqual([
      [17000, 22000, ['BB']], [12000, 10000, ['CC']], [10000, 0, ['AA']],
    ])
    expect(r.meses.reduce((s, m) => s + m.liberado, 0)).toBe(r.presoEmParceladas)
  })
  it('última parcela não deixa nada para depois', () => {
    const r = resumir(fatura([l('AA', 5000, 5, 5)]), true)
    expect(r.parceladas[0].faltam).toBe(0)
    expect(r.presoEmParceladas).toBe(0)
    expect(r.meses).toEqual([])
  })
  it('compra marcada para não contar continua na lista, sem prender limite', () => {
    const cancelada = { ...l('AA', 5000, 1, 5), contaNoLimite: false }
    const r = resumir(fatura([cancelada]), false)
    expect(r.parceladas[0]).toMatchObject({ faltam: 4, preso: 0 })
    expect(r.presoEmParceladas).toBe(0)
    expect(r.outrasDestaFatura).toBe(5000)
  })
  it('estorno diminui a fatura, mas não vira parcela', () => {
    const r = resumir(fatura([l('LOJA', 10000, 1, 4), l('ESTORNO LOJA', -10000, 1, 4)]), false)
    expect(r.parceladas).toHaveLength(1)
    expect(r).toMatchObject({ gastos: 10000, estornos: 10000, somaLida: 0 })
  })
  it('pagamento não é gasto', () => {
    const r = resumir(fatura([l('PAGAMENTO RECEBIDO', -9000), l('LOJA', 1000)]), false)
    expect(r).toMatchObject({ gastos: 1000, pagamentos: 9000, somaLida: 1000 })
  })
  it('sem limite informado, não inventa quanto está livre', () => {
    expect(resumir({ ...base, limiteTotal: null }, false).livre).toBeNull()
  })
  it('sem vencimento, ainda calcula os valores', () => {
    const r = resumir({ ...base, vencimento: null }, false)
    expect(r.presoEmParceladas).toBe(50000)
    expect(r.meses[0].vencimento).toBeNull()
  })
})

describe('categorias', () => {
  it.each([
    ['SUPERMERCADO BOM VIZINHO', 'mercado'], ['MERCADOLIVRE*LOJA', 'lojas'], ['MERCADO PAGO*PADARIA SOL', 'mercado'],
    ['UBER *TRIP', 'transporte'], ['UBER EATS', 'restaurante'], ['IFOOD *CANTINA', 'restaurante'],
    ['NETFLIX.COM', 'assinaturas'], ['AMAZON PRIME', 'assinaturas'], ['AMAZON MARKETPLACE', 'lojas'],
    ['DROGARIA VIDA', 'saude'], ['ÓTICA BOA VISTA', 'saude'], ['ESTACIONAMENTO CENTRAL', 'transporte'],
    ['CINEMA CENTRAL', 'lazer'], ['ZXQ LTDA', 'outros'], ['PETROBRAS POSTO', 'transporte'], ['BARBEARIA DO ZE', 'vestuario'],
  ])('%s → %s', (nome, esperada) => expect(sugerirCategoria(nome)).toBe(esperada))
})
