import { categoriaPorId, type Categoria, type Grupo } from './categorias'
import { somarMeses } from './texto'
import type { Centavos, Data, Fatura, Lancamento } from './tipos'

export interface CompraParcelada {
  lancamento: Lancamento
  valorParcela: Centavos
  atual: number
  total: number
  /** Parcelas que ainda virão depois desta fatura. */
  faltam: number
  /** Quanto desta compra ainda está preso no limite. */
  preso: Centavos
  /** Data da última cobrança, ou null se a fatura não tem vencimento informado. */
  ultimaCobranca: Data | null
}

export interface MesDeLiberacao {
  /** 0 é a fatura atual. */
  mes: number
  vencimento: Data | null
  /** Limite das parceladas que volta ao pagar a fatura deste mês. */
  liberado: Centavos
  /** Parceladas que continuam presas depois desse pagamento. */
  aindaPreso: Centavos
  /** Compras cuja última parcela está nesta fatura. */
  terminam: string[]
}

export function listarParceladas(lancamentos: Lancamento[], vencimento: Data | null, paga: boolean): CompraParcelada[] {
  return lancamentos
    .filter((l) => l.parcela && l.valor > 0 && (l.tipo === 'compra' || l.tipo === 'encargo'))
    .map((l) => {
      const { atual, total } = l.parcela!
      const faltam = total - atual
      const aPagar = faltam + (paga ? 0 : 1)
      return {
        lancamento: l, valorParcela: l.valor, atual, total, faltam,
        preso: l.contaNoLimite ? l.valor * aPagar : 0,
        ultimaCobranca: vencimento && somarMeses(vencimento, faltam),
      }
    })
    .sort((a, b) => b.preso - a.preso || b.valorParcela - a.valorParcela)
}

/** Mês a mês, quanto do limite volta conforme cada fatura é paga por inteiro. */
export function calendario(parceladas: CompraParcelada[], vencimento: Data | null, paga: boolean): MesDeLiberacao[] {
  const contam = parceladas.filter((p) => p.lancamento.contaNoLimite)
  const ultimo = Math.max(-1, ...contam.map((p) => p.faltam))
  let aindaPreso = contam.reduce((s, p) => s + p.preso, 0)
  const meses: MesDeLiberacao[] = []
  for (let mes = paga ? 1 : 0; mes <= ultimo; mes++) {
    const liberado = contam.filter((p) => p.faltam >= mes).reduce((s, p) => s + p.valorParcela, 0)
    aindaPreso -= liberado
    meses.push({
      mes, liberado, aindaPreso,
      vencimento: vencimento && somarMeses(vencimento, mes),
      terminam: contam.filter((p) => p.faltam === mes).map((p) => p.lancamento.descricao),
    })
  }
  return meses
}

export interface GastoPorCategoria {
  categoria: Categoria
  total: Centavos
  itens: Lancamento[]
}

/**
 * Soma compras e encargos por categoria. Pagamentos ficam de fora porque não são gasto.
 * Estornos também ficam de fora das barras e aparecem em separado.
 */
export function porCategoria(lancamentos: Lancamento[]): GastoPorCategoria[] {
  const mapa = new Map<string, Lancamento[]>()
  for (const l of lancamentos) {
    if (l.tipo === 'compra' || l.tipo === 'encargo') mapa.set(l.categoria, [...(mapa.get(l.categoria) ?? []), l])
  }
  return [...mapa]
    .map(([id, itens]) => ({
      categoria: categoriaPorId(id),
      total: itens.reduce((s, l) => s + l.valor, 0),
      itens: itens.sort((a, b) => b.valor - a.valor),
    }))
    .sort((a, b) => b.total - a.total)
}

export interface Resumo {
  gastos: Centavos
  estornos: Centavos
  pagamentos: Centavos
  /** Compras + encargos − estornos. */
  somaLida: Centavos
  totalFatura: Centavos
  /** Total impresso − soma lida; null se a fatura não trouxe o total. */
  diferenca: Centavos | null
  porGrupo: Record<Grupo, Centavos>
  parceladas: CompraParcelada[]
  /** Limite preso pelas compras parceladas (parcela atual, se não paga, mais as futuras). */
  presoEmParceladas: Centavos
  /** Só as parcelas que virão depois desta fatura. */
  presoNoFuturo: Centavos
  /** O resto desta fatura, que também ocupa o limite até ser pago. */
  outrasDestaFatura: Centavos
  livre: Centavos | null
  meses: MesDeLiberacao[]
}

export function resumir(f: Fatura, paga: boolean): Resumo {
  const somar = (ls: Lancamento[]) => ls.reduce((s, l) => s + l.valor, 0)
  const gastosLista = f.lancamentos.filter((l) => l.tipo === 'compra' || l.tipo === 'encargo')
  const gastos = somar(gastosLista)
  const estornos = -somar(f.lancamentos.filter((l) => l.tipo === 'estorno'))
  const pagamentos = -somar(f.lancamentos.filter((l) => l.tipo === 'pagamento'))
  const somaLida = gastos - estornos
  const totalFatura = f.total ?? somaLida
  const porGrupo: Record<Grupo, Centavos> = { necessidade: 0, escolha: 0, custo: 0, indefinido: 0 }
  for (const l of gastosLista) porGrupo[categoriaPorId(l.categoria).grupo] += l.valor

  const parceladas = listarParceladas(f.lancamentos, f.vencimento, paga)
  const contam = parceladas.filter((p) => p.lancamento.contaNoLimite)
  const presoEmParceladas = contam.reduce((s, p) => s + p.preso, 0)
  const parcelasDesta = contam.reduce((s, p) => s + p.valorParcela, 0)
  const outrasDestaFatura = paga ? 0 : Math.max(0, totalFatura - parcelasDesta)
  return {
    gastos, estornos, pagamentos, somaLida, totalFatura,
    diferenca: f.total === null ? null : f.total - somaLida,
    porGrupo, parceladas, presoEmParceladas,
    presoNoFuturo: contam.reduce((s, p) => s + p.valorParcela * p.faltam, 0),
    outrasDestaFatura,
    livre: f.limiteTotal === null ? null : f.limiteTotal - presoEmParceladas - outrasDestaFatura,
    meses: calendario(parceladas, f.vencimento, paga),
  }
}
