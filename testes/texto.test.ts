import { describe, expect, it } from 'vitest'
import { consertarPalavra, lerDataComAno, lerDataNoInicio, lerValorDigitado, lerValores, percentualDaFatura, separarParcela, somarMeses } from '../src/nucleo/texto'

const valores = (s: string) => lerValores(s).map((v) => v.centavos)

describe('valores em dinheiro', () => {
  it.each([
    ['LOJA 120,50', [12050]], ['R$ 1.234,56', [123456]], ['-R$ 10,00', [-1000]], ['R$ -10,00', [-1000]],
    ['−R$ 10,00', [-1000]], ['- 800,00', [-80000]], ['700,00-', [-70000]], ['450,00C', [-45000]],
    ['115,00D', [11500]], ['115,00 CR', [-11500]], ['juros de 12,50% ao mês', []], ['100,00 550,00', [10000, 55000]],
    ['120,50 -10,00', [12050, -1000]], ['LOJA 02/06 120,50', [12050]],
  ])('%s', (texto, esperado) => expect(valores(texto)).toEqual(esperado))

  it('separa moeda estrangeira', () => {
    expect(lerValores('AMAZON US$ 10,00 55,20').map((v) => v.estrangeiro)).toEqual([true, false])
  })
  it('entende o que a pessoa digita', () => {
    expect(lerValorDigitado('8.000')).toBe(800000)
    expect(lerValorDigitado('R$ 1.234,5')).toBe(123450)
    expect(lerValorDigitado('99.90')).toBe(9990)
    expect(lerValorDigitado('abc')).toBeNull()
  })
})

describe('datas', () => {
  it.each([
    ['03/10 LOJA', '03/10', 'LOJA'], ['12 NOV Loja', '12/11', 'Loja'], ['2 11/10 CASA', '11/10', 'CASA'],
    ['05 de dezembro LOJA', '05/12', 'LOJA'],
  ])('%s', (texto, data, resto) => expect(lerDataNoInicio(texto)).toEqual({ data, resto }))
  it('recusa o que não é data', () => {
    expect(lerDataNoInicio('45/13 LOJA')).toBeNull()
    expect(lerDataNoInicio('10 MARTELOS')).toBeNull()
    expect(lerDataNoInicio('LOJA 03/10')).toBeNull()
  })
  it('lê o vencimento', () => {
    expect(lerDataComAno('10/01/2027')).toEqual({ dia: 10, mes: 1, ano: 2027 })
    expect(lerDataComAno('10 JAN 2027')).toEqual({ dia: 10, mes: 1, ano: 2027 })
    expect(lerDataComAno('10 de março de 2027')).toEqual({ dia: 10, mes: 3, ano: 2027 })
  })
  it('soma meses virando o ano e respeitando meses curtos', () => {
    expect(somarMeses({ ano: 2026, mes: 12, dia: 31 }, 2)).toEqual({ ano: 2027, mes: 2, dia: 28 })
  })
})

describe('parcelas no nome da compra', () => {
  it.each([
    ['LOJA X 02/06', 'LOJA X', 2, 6], ['MERCADOLIVRE*LOJAX02/06', 'MERCADOLIVRE*LOJAX', 2, 6],
    ['Mercado Livre - Parcela 2/6', 'Mercado Livre', 2, 6], ['LOJA PARC 03/10 CURITIBA', 'LOJA CURITIBA', 3, 10],
    ['LOJA 02 DE 06', 'LOJA', 2, 6], ['LOJA (02/06)', 'LOJA', 2, 6], ['LOJA Parcela 2 de 6', 'LOJA', 2, 6],
  ])('%s', (texto, descricao, atual, total) =>
    expect(separarParcela(texto)).toEqual({ descricao, parcela: { atual, total } }))
  it('não inventa parcela', () => {
    expect(separarParcela('POSTO 24 HORAS').parcela).toBeNull()
    expect(separarParcela('LOJA 07/03').parcela).toBeNull() // 7 de 3 não existe
  })
})

describe('consertos da leitura de imagem', () => {
  it.each([
    ['RS', 'R$'], ['RS120,50', 'R$120,50'], ['12O,5O', '120,50'], ['120.50', '120,50'], ['1.234.56', '1.234,56'],
    ['1.234', '1.234'], ['LOJA', 'LOJA'], ['02/06', '02/06'],
  ])('%s → %s', (lido, certo) => expect(consertarPalavra(lido)).toBe(certo))
})

describe('percentual sobre o total da fatura', () => {
  it.each([
    [41235, 210433, '19,6%'], [210433, 210433, '100,0%'], [250, 210433, '0,1%'], [193, 210433, 'menos de 0,1%'],
    [1000, 0, null], [1000, -500, null],
  ])('%i de %i', (valor, total, esperado) => expect(percentualDaFatura(valor, total)).toBe(esperado))
})
