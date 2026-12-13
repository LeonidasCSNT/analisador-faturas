import type { Centavos, Data, Parcela } from './tipos'

export function semAcento(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export interface ValorLido {
  centavos: Centavos
  estrangeiro: boolean
  inicio: number
  fim: number
}

const MENOS = '[-\\u2212\\u2013\\u2014]'
const VALOR = new RegExp(
  `(${MENOS})?\\s*(R\\$|US\\$|U\\$S?|USD|EUR|BRL|€)?\\s*(${MENOS})?\\s*` +
    `(?<![\\d.,])(\\d{1,3}(?:\\.\\d{3})+|\\d+),(\\d{2})(?![\\d%])` +
    `(?:((?:${MENOS})(?=\\s|$)|\\s(?:${MENOS})$)|\\s?(CR|DB|C|D)(?![A-Za-z0-9])|\\s?(USD|EUR)\\b)?(?!\\s*%)`,
  'gi',
)

/** Encontra os valores em dinheiro no formato brasileiro (1.234,56) dentro de uma linha. */
export function lerValores(linha: string): ValorLido[] {
  const achados: ValorLido[] = []
  for (const m of linha.matchAll(VALOR)) {
    const [tudo, menosAntes, moeda, menosDepoisDaMoeda, inteiro, cents, menosFinal, sufixo, moedaFinal] = m
    const absoluto = Number(inteiro.replace(/\./g, '')) * 100 + Number(cents)
    const credito = /^cr?$/i.test(sufixo ?? '')
    const negativo = Boolean(menosAntes || menosDepoisDaMoeda || menosFinal || credito)
    const marca = (moeda ?? moedaFinal ?? '').toUpperCase()
    achados.push({
      centavos: negativo && absoluto > 0 ? -absoluto : absoluto,
      estrangeiro: marca !== '' && marca !== 'R$' && marca !== 'BRL',
      inicio: m.index + (tudo.length - tudo.trimStart().length),
      fim: m.index + tudo.length,
    })
  }
  return achados
}

/** Lê um valor digitado pela pessoa: "1.234,56", "1234,5", "1234.56" ou "1234". */
export function lerValorDigitado(s: string): Centavos | null {
  let t = s.replace(/R\$|\s/gi, '')
  if (/,/.test(t)) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Math.round(Number(t) * 100)
}

const formatoReal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export function emReais(c: Centavos): string {
  return formatoReal.format(c / 100)
}

/** Quanto um valor representa do total da fatura, ex.: "19,6%". Devolve null quando não há total para comparar. */
export function percentualDaFatura(valor: Centavos, totalDaFatura: Centavos): string | null {
  if (totalDaFatura <= 0) return null
  const p = (valor / totalDaFatura) * 100
  if (p > 0 && p < 0.1) return 'menos de 0,1%'
  return `${p.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]
const NOME_MES =
  '(jan(?:eiro)?|fev(?:ereiro)?|mar(?:[cç]o)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)'

export interface DataNoInicio {
  data: string
  /** Texto que vem depois da data. */
  resto: string
}

const dois = (n: number) => String(n).padStart(2, '0')
const diaMesValidos = (d: number, m: number) => d >= 1 && d <= 31 && m >= 1 && m <= 12

// Antes da data pode haver um símbolo de compra por aproximação ou o número do cartão adicional.
const DATA_NUMERICA = /^[^A-Za-z0-9]{0,4}(?:\d\s+)?(\d{2})\s?[/.]\s?(\d{2})(?:[/.](\d{4}|\d{2}))?(?![\d/,])/
const DATA_POR_NOME = new RegExp(
  `^[^A-Za-z0-9]{0,4}(\\d{1,2})\\s*(?:de\\s+|/)?${NOME_MES}(?![a-zà-ú])\\.?(?:\\s*(?:de\\s+|/)?(20\\d{2}))?`, 'i',
)

export function lerDataNoInicio(linha: string): DataNoInicio | null {
  const n = DATA_NUMERICA.exec(linha)
  if (n && diaMesValidos(+n[1], +n[2])) {
    return { data: `${n[1]}/${n[2]}`, resto: linha.slice(n[0].length).trim() }
  }
  const p = DATA_POR_NOME.exec(linha)
  if (p) {
    const mes = MESES_CURTOS.indexOf(semAcento(p[2]).slice(0, 3)) + 1
    if (diaMesValidos(+p[1], mes)) {
      return { data: `${dois(+p[1])}/${dois(mes)}`, resto: linha.slice(p[0].length).trim() }
    }
  }
  return null
}

const DATA_COM_ANO = /(?<!\d)(\d{2})\s?[/.-]\s?(\d{2})\s?[/.-]\s?(\d{4}|\d{2})(?!\d)/
const DATA_COM_ANO_NOME = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:de\\s+|/)?${NOME_MES}\\.?\\s*(?:de\\s+|/)?(20\\d{2})`, 'i')

export function lerDataComAno(s: string): Data | null {
  const n = DATA_COM_ANO.exec(s)
  if (n && diaMesValidos(+n[1], +n[2])) {
    return { dia: +n[1], mes: +n[2], ano: +n[3] < 100 ? 2000 + +n[3] : +n[3] }
  }
  const p = DATA_COM_ANO_NOME.exec(s)
  if (p) return { dia: +p[1], mes: MESES_CURTOS.indexOf(semAcento(p[2]).slice(0, 3)) + 1, ano: +p[3] }
  return null
}

const FORMAS_DE_PARCELA = [
  /\(?\bparc(?:ela)?s?\.?\s*:?\s*(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})(?!\d)\)?/gi,
  /(?<![\d/])(\d{2})\s+de\s+(\d{2})(?![\d/])/gi,
  // Vários bancos cortam o nome da loja e colam a parcela nele: "MERCADOLIVRE*LOJ02/06".
  /\(?(?<![\d/.,])(\d{2})\/(\d{2})(?![\d/])\)?/g,
  /(?<=^|[\s(])\(?(\d{1,2})\/(\d{1,2})\)?(?=$|\s)/g,
]

/** Acha "02/06", "Parcela 2 de 6", "PARC 02/06"... e devolve a descrição sem esse trecho. */
export function separarParcela(descricao: string): { descricao: string; parcela: Parcela | null } {
  for (const forma of FORMAS_DE_PARCELA) {
    const achados = [...descricao.matchAll(forma)].filter((m) => +m[1] >= 1 && +m[2] >= 2 && +m[1] <= +m[2])
    const m = achados.at(-1)
    if (m) {
      const antes = descricao.slice(0, m.index)
      const depois = descricao.slice(m.index + m[0].length)
      return { descricao: limparDescricao(`${antes} ${depois}`), parcela: { atual: +m[1], total: +m[2] } }
    }
  }
  return { descricao: limparDescricao(descricao), parcela: null }
}

export function limparDescricao(s: string): string {
  return s
    .replace(/[•*·]{2,}\s*\d{4}\b/g, ' ') // final do cartão, ex.: "•••• 1234"
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—|.,:;"'”“]+|[\s\-–—|:]+$/g, '')
    .trim()
}

export function somarMeses(d: Data, n: number): Data {
  const indice = d.ano * 12 + (d.mes - 1) + n
  const ano = Math.floor(indice / 12)
  const mes = (indice % 12) + 1
  const ultimoDia = new Date(ano, mes, 0).getDate()
  return { ano, mes, dia: Math.min(d.dia, ultimoDia) }
}

export function escreverData(d: Data): string {
  return `${dois(d.dia)}/${dois(d.mes)}/${d.ano}`
}
export function escreverMes(d: Data): string {
  return `${MESES[d.mes - 1]} de ${d.ano}`
}

/** Conserta trocas comuns do reconhecimento de imagem, só onde o resultado é claramente dinheiro. */
export function consertarPalavra(p: string): string {
  return p
    .replace(/^([-−]?)R[S5§](?=$|[\d-])/, '$1R$')
    .replace(/(?<=\d|[.,])[OoQ](?=[\d.,]|$)/g, '0')
    .replace(/^([-−]?(?:R\$)?\d{1,3}(?:\.\d{3})*)\.(\d{2})([-−]?)$/, '$1,$2$3')
}
