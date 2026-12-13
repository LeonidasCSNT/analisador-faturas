import { useState } from 'react'
import { CATEGORIAS } from '../nucleo/categorias'
import { lerValorDigitado } from '../nucleo/texto'
import type { Centavos, Parcela, TipoLancamento } from '../nucleo/tipos'
import { Dialogo } from './Dialogo'

export interface Rascunho {
  id: string | null
  pendenteId?: string
  data: string
  descricao: string
  /** Sempre positivo; o tipo define se soma ou diminui. */
  valor: Centavos | null
  tipo: TipoLancamento
  parcela: Parcela | null
  contaNoLimite: boolean
  internacional: boolean
  categoria: string
  origem: string
}

const TIPOS: [TipoLancamento, string][] = [
  ['compra', 'Compra'],
  ['encargo', 'Juros, taxa ou anuidade'],
  ['estorno', 'Dinheiro devolvido (estorno)'],
  ['pagamento', 'Pagamento que eu fiz'],
]

interface Props {
  rascunho: Rascunho
  aoSalvar: (r: Rascunho) => void
  aoApagar: (id: string) => void
  aoFechar: () => void
}

export function Editor({ rascunho, aoSalvar, aoApagar, aoFechar }: Props) {
  const [r, setR] = useState(rascunho)
  const [valor, setValor] = useState(r.valor === null ? '' : (r.valor / 100).toFixed(2).replace('.', ','))
  const [parcelada, setParcelada] = useState(r.parcela !== null)
  const [atual, setAtual] = useState(String(r.parcela?.atual ?? ''))
  const [total, setTotal] = useState(String(r.parcela?.total ?? ''))
  const [erro, setErro] = useState('')
  const gasto = r.tipo === 'compra' || r.tipo === 'encargo'

  function salvar() {
    const centavos = lerValorDigitado(valor)
    if (!r.descricao.trim()) return setErro('Escreva o nome da compra.')
    if (!centavos) return setErro('Escreva o valor, por exemplo 120,50.')
    const a = Number(atual)
    const t = Number(total)
    if (parcelada && !(Number.isInteger(a) && Number.isInteger(t) && a >= 1 && t >= 2 && a <= t && t <= 120)) {
      return setErro('Confira as parcelas. Se a fatura mostra 02/06, escreva 2 e 6.')
    }
    aoSalvar({ ...r, descricao: r.descricao.trim(), valor: centavos, parcela: parcelada ? { atual: a, total: t } : null })
  }

  return (
    <Dialogo titulo={r.id ? 'Corrigir lançamento' : 'Incluir lançamento'} aoFechar={aoFechar}>
      <form noValidate onChange={() => setErro('')} onSubmit={(e) => { e.preventDefault(); salvar() }}>
        {r.origem && <p className="miudo">Na fatura está escrito: <q>{r.origem}</q></p>}
        <label className="campo">Nome
          <input value={r.descricao} onChange={(e) => setR({ ...r, descricao: e.target.value })} />
        </label>
        <div className="lado-a-lado">
          <label className="campo">{parcelada ? 'Valor de uma parcela (R$)' : 'Valor (R$)'}
            <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
          </label>
          <label className="campo">Dia e mês
            <input placeholder="05/12" value={r.data} onChange={(e) => setR({ ...r, data: e.target.value })} />
          </label>
        </div>
        <label className="campo">O que é
          <select value={r.tipo} onChange={(e) => {
            const tipo = e.target.value as TipoLancamento
            setR({ ...r, tipo, categoria: tipo === 'encargo' ? 'taxas' : r.categoria })
          }}>
            {TIPOS.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </label>
        {gasto && (
          <label className="campo">Categoria
            <select value={r.categoria} onChange={(e) => setR({ ...r, categoria: e.target.value })}>
              {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </label>
        )}
        <label className="marcar">
          <input type="checkbox" checked={parcelada} onChange={(e) => setParcelada(e.target.checked)} />
          É uma compra parcelada
        </label>
        {parcelada && (
          <>
            <div className="lado-a-lado">
              <label className="campo">Parcela desta fatura
                <input inputMode="numeric" value={atual} onChange={(e) => setAtual(e.target.value)} />
              </label>
              <label className="campo">Total de parcelas
                <input inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value)} />
              </label>
            </div>
            <label className="marcar">
              <input type="checkbox" checked={r.contaNoLimite} onChange={(e) => setR({ ...r, contaNoLimite: e.target.checked })} />
              As parcelas que faltam prendem o limite
            </label>
          </>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="acoes">
          <button className="principal" type="submit">Salvar</button>
          <button type="button" onClick={aoFechar}>Cancelar</button>
          {r.id && <button type="button" className="apagar" onClick={() => aoApagar(r.id!)}>Apagar lançamento</button>}
        </div>
      </form>
    </Dialogo>
  )
}
