import type { Pagina, Pedaco } from './tipos'
import { lerDataNoInicio, lerValores } from './texto'

export interface Celula {
  texto: string
  x0: number
  x1: number
}
export interface Linha {
  celulas: Celula[]
  texto: string
}

function paraLinha(celulas: Celula[]): Linha {
  return { celulas, texto: celulas.map((c) => c.texto).join(' ') }
}

/** Junta os pedaços soltos da página em linhas, e cada linha em células separadas por espaços largos. */
export function montarLinhas(pedacos: Pedaco[]): Linha[] {
  const uteis = pedacos.filter((p) => p.texto.trim() !== '' && p.altura > 0)
  const ordenados = [...uteis].sort((a, b) => a.y + a.altura / 2 - (b.y + b.altura / 2))
  const grupos: { centro: number; altura: number; itens: Pedaco[] }[] = []
  for (const p of ordenados) {
    const centro = p.y + p.altura / 2
    const ultimo = grupos.at(-1)
    if (ultimo && Math.abs(centro - ultimo.centro) < 0.5 * Math.min(ultimo.altura, p.altura)) {
      ultimo.itens.push(p)
      ultimo.centro += (centro - ultimo.centro) / ultimo.itens.length
    } else {
      grupos.push({ centro, altura: p.altura, itens: [p] })
    }
  }
  return grupos.map(({ itens }) => {
    itens.sort((a, b) => a.x - b.x)
    const celulas: Celula[] = []
    for (const p of itens) {
      const atual = celulas.at(-1)
      const vao = atual ? p.x - atual.x1 : Infinity
      if (!atual || vao > p.altura * 1.1) {
        celulas.push({ texto: p.texto.trim(), x0: p.x, x1: p.x + p.largura })
      } else {
        const separa = vao > p.altura * 0.12 || /\s$/.test(atual.texto) || /^\s/.test(p.texto)
        atual.texto = atual.texto.trimEnd() + (separa ? ' ' : '') + p.texto.trim()
        atual.x1 = Math.max(atual.x1, p.x + p.largura)
      }
    }
    return paraLinha(celulas)
  })
}

const ehValor = (c: Celula | undefined) => Boolean(c && /,\d{2}\s*(?:[-−]|[CD])?$/i.test(c.texto) && lerValores(c.texto).length)

/**
 * Algumas faturas (Itaú e Santander, por exemplo) imprimem duas listas lado a lado.
 * Procura onde começa a segunda lista: uma data que vem logo depois de um valor em dinheiro,
 * ou datas repetidas na metade direita sem nada à esquerda. Uma coluna "02/06" de parcela
 * não engana a regra, porque antes dela vem o nome da loja e não um valor.
 */
export function acharDivisao(linhas: Linha[], larguraPagina: number): number | null {
  let comValorAntes = 0
  let sozinhas = 0
  let menorData = Infinity
  let maiorFimDeValor = 0
  for (const { celulas } of linhas) {
    celulas.forEach((c, i) => {
      if (c.x0 < larguraPagina * 0.35 || !lerDataNoInicio(c.texto)) return
      if (i > 0 && ehValor(celulas[i - 1])) {
        comValorAntes++
        maiorFimDeValor = Math.max(maiorFimDeValor, celulas[i - 1].x1)
        menorData = Math.min(menorData, c.x0)
      } else if (i === 0 && celulas.length > 1) {
        sozinhas++
        menorData = Math.min(menorData, c.x0)
      }
    })
  }
  if (comValorAntes < 1 && sozinhas < 2) return null
  return maiorFimDeValor > 0 && maiorFimDeValor < menorData
    ? (maiorFimDeValor + menorData) / 2
    : menorData - larguraPagina * 0.01
}

/** Devolve as linhas na ordem de leitura: a coluna da esquerda inteira e depois a da direita. */
export function emOrdemDeLeitura(linhas: Linha[], larguraPagina: number): Linha[] {
  const divisao = acharDivisao(linhas, larguraPagina)
  if (divisao === null) return linhas
  const esquerda: Linha[] = []
  const direita: Linha[] = []
  for (const l of linhas) {
    const e = l.celulas.filter((c) => c.x0 < divisao)
    const d = l.celulas.filter((c) => c.x0 >= divisao)
    if (e.length) esquerda.push(paraLinha(e))
    if (d.length) direita.push(paraLinha(d))
  }
  return [...esquerda, ...direita]
}

/** Transforma texto puro em páginas, tratando dois ou mais espaços como troca de coluna. */
export function paginaDeTexto(texto: string): Pagina {
  const pedacos: Pedaco[] = []
  texto.split(/\r?\n/).forEach((linha, i) => {
    for (const m of linha.matchAll(/\S+(?: \S+)*/g)) {
      pedacos.push({ texto: m[0], x: m.index * 5, y: i * 12, largura: m[0].length * 5, altura: 8 })
    }
  })
  return { largura: Math.max(400, ...pedacos.map((p) => p.x + p.largura)), pedacos }
}
