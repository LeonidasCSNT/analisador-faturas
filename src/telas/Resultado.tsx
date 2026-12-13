import { useId, useState, type ReactNode } from 'react'
import { CATEGORIAS } from '../nucleo/categorias'
import { porCategoria, type CompraParcelada, type Resumo } from '../nucleo/parcelas'
import { emReais, escreverData, escreverMes, lerValorDigitado, MESES, percentualDaFatura } from '../nucleo/texto'
import type { Centavos, Data, Fatura, Lancamento, LinhaPendente } from '../nucleo/tipos'

type DadosDaFatura = Partial<Pick<Fatura, 'limiteTotal' | 'vencimento' | 'total'>>

interface Props {
  fatura: Fatura
  paga: boolean
  usouImagem: boolean
  exemplo: boolean
  resumo: Resumo
  lembrar: boolean
  lendo: string | null
  erro: string | null
  aoLembrar: (v: boolean) => void
  aoMarcarPaga: (v: boolean) => void
  aoMudarDados: (d: DadosDaFatura) => void
  aoMudarCategoria: (l: Lancamento, categoria: string) => void
  aoEditar: (l: Lancamento) => void
  aoIncluir: (p?: LinhaPendente) => void
  aoIgnorar: (id: string) => void
  aoContarNoLimite: (id: string, conta: boolean) => void
  aoLerComoImagem?: () => void
  aoTrocar: () => void
  aoApagarTudo: () => void
}

const porcento = (parte: number, todo: number) => (todo > 0 ? Math.round((parte / todo) * 100) : 0)
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function Resultado(p: Props) {
  const { fatura, resumo } = p
  return (
    <main>
      <Topo {...p} />
      <Conferencia {...p} />
      <Parte titulo="Para onde foi o dinheiro" texto="Cada compra entrou em uma categoria. Abra uma delas para ver os itens e corrigir o que estiver no lugar errado. A porcentagem mostra quanto cada compra pesa no total da fatura.">
        <Categorias {...p} />
      </Parte>
      <Parte
        titulo="Suas compras parceladas"
        texto="Cada quadradinho é uma parcela. A compra ocupa o limite pelo valor que ainda falta pagar, e não só pela parcela do mês."
      >
        {resumo.parceladas.length === 0 ? (
          <p>Não encontramos compras parceladas nesta fatura.</p>
        ) : (
          <>
            <p className="legenda-parcelas" aria-hidden="true">
              <span><i className="p paga" /> Já cobradas</span>
              <span><i className="p agora" /> {p.paga ? 'Desta fatura (paga)' : 'Desta fatura'}</span>
              <span><i className="p falta" /> Ainda faltam</span>
            </p>
            <ul className="carnes">
              {resumo.parceladas.map((c) => <Carne key={c.lancamento.id} compra={c} {...p} />)}
            </ul>
          </>
        )}
      </Parte>
      <Parte
        titulo="Quando o seu limite volta"
        texto="O limite volta aos poucos, cada vez que você paga uma fatura inteira. Aqui entram só as compras parceladas que aparecem nesta fatura."
      >
        <Calendario {...p} />
      </Parte>
      <Parte titulo="Como fizemos a conta" texto="A regra usada e o que cada palavra da fatura quer dizer.">
        <Explicacoes />
      </Parte>
      <footer className="miolo rodape">
        <label className="marcar">
          <input type="checkbox" checked={p.lembrar} onChange={(e) => p.aoLembrar(e.target.checked)} />
          <span>
            Lembrar desta fatura e das minhas correções neste aparelho
            <small>Deixe desmarcado se outras pessoas usam este aparelho. {p.exemplo && 'A fatura de exemplo não é guardada.'}</small>
          </span>
        </label>
        <div className="acoes">
          <button onClick={p.aoTrocar}>Ver outra fatura</button>
          <button className="apagar" onClick={p.aoApagarTudo}>Apagar tudo deste aparelho</button>
        </div>
        <details>
          <summary>Ver todo o texto lido da fatura</summary>
          <pre>{fatura.textoLido.join('\n')}</pre>
        </details>
      </footer>
    </main>
  )
}

function Parte({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className="miolo parte" aria-labelledby={id}>
      <header>
        <h2 id={id}>{titulo}</h2>
        <p>{texto}</p>
      </header>
      <div>{children}</div>
    </section>
  )
}

function Topo({ fatura, resumo, paga, exemplo, aoMarcarPaga, aoMudarDados, aoTrocar }: Props) {
  const { vencimento, limiteTotal } = fatura
  const { presoEmParceladas: preso, outrasDestaFatura: outras, livre } = resumo
  const estourou = livre !== null && livre < 0
  return (
    <div className="faixa">
      <div className="miolo topo">
        <div className="barra">
          <span>{fatura.banco ?? (exemplo ? 'Fatura de exemplo, com dados inventados' : 'Sua fatura')}</span>
          <button onClick={aoTrocar}>Ver outra fatura</button>
        </div>
        <div className="resposta">
          <h1>
            {vencimento ? `A fatura de ${MESES[vencimento.mes - 1]} é de ` : 'Esta fatura é de '}
            <span className="inteiro">{emReais(resumo.totalFatura)}</span>
          </h1>
          <p className="abertura">
            {preso > 0 ? (
              <>
                As compras parceladas prendem <strong>{emReais(preso)}</strong>
                {limiteTotal ? <> do seu limite, ou seja, {porcento(preso, limiteTotal)}% dele.</> : ' do seu limite.'}
              </>
            ) : 'Nenhuma compra parcelada está prendendo o seu limite.'}
          </p>
          <label className="marcar">
            <input type="checkbox" checked={paga} onChange={(e) => aoMarcarPaga(e.target.checked)} />
            Já paguei esta fatura inteira
          </label>
        </div>
        <div className="limite">
          {limiteTotal ? (
            <>
              <CartaoDeLimite limite={limiteTotal} preso={preso} outras={outras} />
              <dl className="partes-do-limite">
                <div><dt><i className="cor preso" />Preso em compras parceladas</dt><dd>{emReais(preso)}</dd></div>
                {!paga && <div><dt><i className="cor outras" />Resto desta fatura</dt><dd>{emReais(outras)}</dd></div>}
                <div><dt><i className="cor livre" />{estourou ? 'Passou do limite em' : 'Livre para usar'}</dt><dd>{emReais(Math.abs(livre!))}</dd></div>
              </dl>
              <p className="miudo">
                {estourou
                  ? 'A conta passou do limite informado. Confira se o limite está certo.'
                  : 'O valor livre é uma estimativa. Compras feitas depois do fechamento desta fatura não aparecem aqui.'}
              </p>
            </>
          ) : (
            <p className="sem-limite">
              Não encontramos o limite do cartão na fatura. Informe abaixo para ver quanto está livre. Ele aparece no
              aplicativo do banco.
            </p>
          )}
          <div className="lado-a-lado">
            <CampoDeValor rotulo="Limite total do cartão" valor={limiteTotal} aoMudar={(v) => aoMudarDados({ limiteTotal: v })} />
            <CampoDeData rotulo="Vencimento" valor={vencimento} aoMudar={(v) => aoMudarDados({ vencimento: v })} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** O próprio cartão representa o limite: a parte pintada já está ocupada. */
function CartaoDeLimite({ limite, preso, outras }: { limite: Centavos; preso: Centavos; outras: Centavos }) {
  const base = Math.max(limite, preso + outras)
  const a = (preso / base) * 100
  const b = (outras / base) * 100
  return (
    <figure className="cartao">
      <div role="img" aria-label={`Do limite de ${emReais(limite)}, ${porcento(preso, limite)}% está preso em compras parceladas e ${porcento(outras, limite)}% no resto desta fatura.`}>
        <span className="preso" style={{ width: `${a}%` }}>{a >= 22 && <b>{porcento(preso, limite)}% preso</b>}</span>
        <span className="outras" style={{ width: `${b}%` }} />
        <span className="livre">{100 - a - b >= 24 && <b>{porcento(limite - preso - outras, limite)}% livre</b>}</span>
      </div>
      <figcaption>O cartão inteiro vale {emReais(limite)}</figcaption>
    </figure>
  )
}

function CampoDeValor({ rotulo, valor, aoMudar }: { rotulo: string; valor: Centavos | null; aoMudar: (v: Centavos | null) => void }) {
  const escrever = (v: Centavos | null) => (v === null ? '' : emReais(v).replace(/^R\$\s*/, ''))
  const [texto, setTexto] = useState<string | null>(null)
  const [erro, setErro] = useState(false)
  function confirmar() {
    if (texto === null) return
    const v = lerValorDigitado(texto)
    if (texto.trim() && !v) return setErro(true)
    setErro(false)
    setTexto(null)
    aoMudar(v || null)
  }
  return (
    <label className="campo">{rotulo}
      <span className="com-prefixo">R$
        <input inputMode="decimal" placeholder="5.000,00" value={texto ?? escrever(valor)} aria-invalid={erro}
          onChange={(e) => setTexto(e.target.value)} onBlur={confirmar}
          onKeyDown={(e) => { if (e.key === 'Enter') confirmar() }} />
      </span>
      {erro && <span className="erro">Escreva só o valor, por exemplo 5.000,00.</span>}
    </label>
  )
}

function CampoDeData({ rotulo, valor, aoMudar }: { rotulo: string; valor: Data | null; aoMudar: (v: Data | null) => void }) {
  const dois = (n: number) => String(n).padStart(2, '0')
  return (
    <label className="campo">{rotulo}
      <input type="date" value={valor ? `${valor.ano}-${dois(valor.mes)}-${dois(valor.dia)}` : ''}
        onChange={(e) => {
          const [ano, mes, dia] = e.target.value.split('-').map(Number)
          // Enquanto a pessoa digita o ano, o navegador envia anos incompletos.
          if (!e.target.value || ano >= 2000) aoMudar(e.target.value ? { ano, mes, dia } : null)
        }} />
    </label>
  )
}

/** Mostra se a leitura bate com o total impresso e o que ficou de fora. Nada é escondido. */
function Conferencia({ fatura, resumo, usouImagem, lendo, erro, aoIncluir, aoIgnorar, aoEditar, aoLerComoImagem, aoMudarDados }: Props) {
  const { diferenca } = resumo
  const bate = diferenca !== null && Math.abs(diferenca) <= 1
  const pendentes = fatura.naoReconhecidas
  const comAviso = fatura.lancamentos.filter((l) => l.avisos.length > 0)
  return (
    <section className="miolo conferencia" aria-labelledby="conferencia">
      <h2 id="conferencia">
        {bate && pendentes.length === 0 ? 'A leitura bate com o total da fatura' : 'Confira antes de confiar nos números'}
      </h2>
      {diferenca === null && <p>Não achamos o total impresso na fatura, então usamos a soma do que foi lido: {emReais(resumo.somaLida)}.</p>}
      {bate && pendentes.length > 0 && <p>A soma das compras lidas bate com o total impresso.</p>}
      {diferenca !== null && !bate && (
        <p>
          A fatura diz {emReais(fatura.total!)} e as compras que lemos somam {emReais(resumo.somaLida)}.{' '}
          {diferenca > 0 ? <>Faltam <strong>{emReais(diferenca)}</strong>.</> : <>Sobram <strong>{emReais(-diferenca)}</strong>.</>}{' '}
          {diferenca > 0
            ? 'Pode ser uma compra que não conseguimos ler ou uma dívida que veio da fatura anterior.'
            : 'Pode ser uma compra lida duas vezes ou um crédito que não reconhecemos.'}
        </p>
      )}
      {!bate && (
        <div className="total-da-fatura">
          <CampoDeValor rotulo="Total escrito na fatura" valor={fatura.total} aoMudar={(total) => aoMudarDados({ total })} />
        </div>
      )}
      {usouImagem && <p>Esta leitura foi feita a partir de imagem, que erra mais do que o PDF. Compare os valores com a fatura.</p>}

      {pendentes.length > 0 && (
        <>
          <h3>{contar(pendentes.length, 'linha que não entendemos', 'linhas que não entendemos')}</h3>
          <ul className="linhas">
            {pendentes.map((l) => (
              <li key={l.id}>
                <div><q>{l.texto}</q><small>{l.motivo}</small></div>
                <div className="acoes">
                  <button onClick={() => aoIncluir(l)}>Completar</button>
                  <button onClick={() => aoIgnorar(l.id)}>Não é compra</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {comAviso.length > 0 && (
        <details>
          <summary>{contar(comAviso.length, 'item para conferir', 'itens para conferir')}</summary>
          <ul className="linhas">
            {comAviso.map((l) => (
              <li key={l.id}>
                <div>{l.descricao}, {emReais(l.valor)}{l.avisos.map((a) => <small key={a}>{a}</small>)}</div>
                <div className="acoes"><button onClick={() => aoEditar(l)}>Corrigir</button></div>
              </li>
            ))}
          </ul>
        </details>
      )}
      {fatura.futuras.length > 0 && (
        <details>
          <summary>{contar(fatura.futuras.length, 'parcela de próximas faturas', 'parcelas de próximas faturas')} fora da soma</summary>
          <p>O banco lista estas parcelas para os meses seguintes. Elas não são cobradas agora, por isso não entraram na soma. Se alguma for desta fatura, inclua.</p>
          <ul className="linhas">
            {fatura.futuras.map((l) => (
              <li key={l.id}>
                <q>{l.texto}</q>
                <div className="acoes"><button onClick={() => aoIncluir(l)}>É desta fatura</button></div>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="acoes">
        <button onClick={() => aoIncluir()}>Incluir uma compra</button>
        {aoLerComoImagem && <button disabled={lendo !== null} onClick={aoLerComoImagem}>Ler de novo como imagem</button>}
      </div>
      {aoLerComoImagem && <p className="miudo">Use “Ler de novo como imagem” se os nomes ou valores saíram embaralhados. Suas correções desta fatura serão refeitas do zero.</p>}
      <p className="situacao" role="status">{lendo}</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </section>
  )
}

function Categorias({ fatura, resumo, aoMudarCategoria, aoEditar }: Props) {
  const grupos = porCategoria(fatura.lancamentos)
  const maior = grupos[0]?.total ?? 1
  const { necessidade, escolha, custo, indefinido } = resumo.porGrupo
  const estornos = fatura.lancamentos.filter((l) => l.tipo === 'estorno')
  const pagamentos = fatura.lancamentos.filter((l) => l.tipo === 'pagamento')
  if (grupos.length === 0) return <p>Nenhuma compra foi lida.</p>
  return (
    <>
      <p className="frase">
        De cada R$ 100 gastos, cerca de R$ {porcento(necessidade, resumo.gastos)} foram para necessidades e
        R$ {porcento(escolha, resumo.gastos)} para lazer e outras escolhas.
        {custo > 0 && <> Você pagou {emReais(custo)} em juros e taxas do cartão.</>}
        {indefinido > 0 && <> Falta classificar {emReais(indefinido)}.</>}
      </p>
      <div className="categorias">
        {grupos.map(({ categoria, total, itens }) => (
          <details key={categoria.id}>
            <summary>
              <span className="nome">{categoria.nome}</span>
              <span className="valor">{emReais(total)}</span>
              <span className="trilho"><span style={{ width: `${Math.max(0.5, (total / maior) * 100)}%` }} /></span>
              <small>{contar(itens.length, 'item', 'itens')}<Percentual valor={total} total={resumo.totalFatura} antes=", " /></small>
            </summary>
            <p className="miudo">Aqui entram, por exemplo: {categoria.exemplos}.</p>
            <ul className="linhas">
              {itens.map((l) => (
                <li key={l.id}>
                  <div>
                    {l.descricao}
                    <small>
                      {l.data && `Dia ${l.data}`}
                      {l.parcela && `, parcela ${l.parcela.atual} de ${l.parcela.total}`}
                      {l.internacional && ', compra internacional'}
                    </small>
                  </div>
                  <div className="quanto">
                    <strong>{emReais(l.valor)}</strong>
                    <small><Percentual valor={l.valor} total={resumo.totalFatura} /></small>
                  </div>
                  <div className="acoes">
                    <select aria-label={`Categoria de ${l.descricao}`} value={l.categoria} onChange={(e) => aoMudarCategoria(l, e.target.value)}>
                      {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                    <button onClick={() => aoEditar(l)} aria-label={`Corrigir ${l.descricao}`}>Corrigir</button>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))}
        <ForaDosGastos titulo="Dinheiro devolvido" total={resumo.estornos} itens={estornos} aoEditar={aoEditar}
          texto="São os estornos: compras canceladas ou devolvidas. Eles diminuem o total da fatura." />
        <ForaDosGastos titulo="Pagamentos que você fez" total={resumo.pagamentos} itens={pagamentos} aoEditar={aoEditar}
          texto="Normalmente é o pagamento da fatura do mês passado. Não é gasto, então fica fora das contas." />
      </div>
    </>
  )
}

function Percentual({ valor, total, antes = '' }: { valor: Centavos; total: Centavos; antes?: string }) {
  const p = percentualDaFatura(valor, total)
  return p && <>{antes}{p} da fatura</>
}

function ForaDosGastos({ titulo, texto, total, itens, aoEditar }: {
  titulo: string; texto: string; total: Centavos; itens: Lancamento[]; aoEditar: (l: Lancamento) => void
}) {
  if (itens.length === 0) return null
  return (
    <details className="fora">
      <summary><span className="nome">{titulo}</span><span className="valor">{emReais(total)}</span><small>Não entra nos gastos</small></summary>
      <p className="miudo">{texto}</p>
      <ul className="linhas">
        {itens.map((l) => (
          <li key={l.id}>
            <div>{l.descricao}<small>{l.data && `Dia ${l.data}`}</small></div>
            <strong>{emReais(-l.valor)}</strong>
            <div className="acoes"><button onClick={() => aoEditar(l)} aria-label={`Corrigir ${l.descricao}`}>Corrigir</button></div>
          </li>
        ))}
      </ul>
    </details>
  )
}

function Carne({ compra: c, paga, resumo, aoEditar, aoContarNoLimite }: { compra: CompraParcelada } & Props) {
  const { lancamento: l } = c
  return (
    <li className={l.contaNoLimite ? '' : 'sem-prender'}>
      <div className="carne-topo">
        <h3>{l.descricao}</h3>
        <div className="quanto">
          <strong>{emReais(c.valorParcela)} <span>por mês</span></strong>
          <small><Percentual valor={c.valorParcela} total={resumo.totalFatura} /></small>
        </div>
      </div>
      <div className="talao" role="img" aria-label={`Parcela ${c.atual} de ${c.total}. Faltam ${c.faltam}.`}>
        {Array.from({ length: c.total }, (_, i) => (
          <i key={i} className={`p ${i + 1 < c.atual ? 'paga' : i + 1 === c.atual ? 'agora' : 'falta'}`}>
            {i + 1 === c.atual ? c.atual : ''}
          </i>
        ))}
      </div>
      <p>
        {c.faltam === 0 ? (
          <><strong>Esta é a última parcela.</strong> {paga ? 'Compra quitada.' : 'Depois deste pagamento, a compra está quitada.'}</>
        ) : (
          <>
            <strong>{c.faltam === 1 ? 'Falta 1 parcela' : `Faltam ${c.faltam} parcelas`}</strong> depois desta.
            {c.ultimaCobranca && ` A última vem em ${escreverMes(c.ultimaCobranca)}.`}
          </>
        )}{' '}
        {l.contaNoLimite
          ? c.preso > 0 && <>Prende {emReais(c.preso)} do limite.</>
          : <>Não entrou na conta do limite.</>}
      </p>
      <div className="acoes">
        <label className="marcar">
          <input type="checkbox" checked={l.contaNoLimite} onChange={(e) => aoContarNoLimite(l.id, e.target.checked)} />
          Prende o limite
        </label>
        <button onClick={() => aoEditar(l)} aria-label={`Corrigir ${l.descricao}`}>Corrigir</button>
      </div>
    </li>
  )
}

function Calendario({ resumo, fatura, paga }: Props) {
  const { meses } = resumo
  if (meses.length === 0) return <p>Não há limite preso em compras parceladas, então não há nada para liberar.</p>
  const maior = Math.max(...meses.map((m) => m.liberado))
  const fim = meses.at(-1)!
  return (
    <>
      <p className="frase">
        {fim.vencimento
          ? <>Se você não fizer novas compras parceladas, em {escreverMes(fim.vencimento)} todo esse limite estará livre de novo.</>
          : <>Informe o vencimento no alto da página para ver os nomes dos meses.</>}
      </p>
      <table className="calendario">
        <thead><tr><th scope="col">Ao pagar a fatura de</th><th scope="col">Volta para o limite</th><th scope="col">Ainda fica preso</th></tr></thead>
        <tbody>
          {meses.map((m) => (
            <tr key={m.mes} className={m.mes === 0 ? 'agora' : ''}>
              <th scope="row">
                {m.vencimento ? escreverMes(m.vencimento) : m.mes === 0 ? 'Esta fatura' : `Daqui a ${contar(m.mes, 'mês', 'meses')}`}
                {m.mes === 0 && fatura.vencimento && <small>Esta fatura, vence em {escreverData(fatura.vencimento)}</small>}
              </th>
              <td className="volta">
                <span className="trilho"><span style={{ width: `${(m.liberado / maior) * 100}%` }} /></span>
                <strong>{emReais(m.liberado)}</strong>
                {m.terminam.length > 0 && <small>Termina: {m.terminam.join(', ')}</small>}
              </td>
              <td className="fica"><span className="so-celular">Ainda fica preso: </span>{emReais(m.aindaPreso)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!paga && resumo.outrasDestaFatura > 0 && (
        <p>
          Ao pagar esta fatura inteira, voltam também {emReais(resumo.outrasDestaFatura)} das outras compras do mês. No total,
          são {emReais(resumo.outrasDestaFatura + meses[0].liberado)} de volta ao limite.
        </p>
      )}
    </>
  )
}

const TERMOS: [string, string][] = [
  ['Limite', 'É o máximo que o banco deixa você gastar no cartão. Não é dinheiro seu: é um empréstimo que você paga na fatura.'],
  ['Limite preso (ou retido)', 'É a parte do limite ocupada por compras que você ainda não terminou de pagar. Enquanto está presa, não dá para usar em outra compra.'],
  ['Vencimento', 'É o último dia para pagar a fatura sem multa.'],
  ['Fechamento', 'É o dia em que o banco fecha a conta do mês. O que você compra depois dele vai para a fatura seguinte.'],
  ['Pagamento mínimo', 'É o menor valor aceito no mês. O que você deixa de pagar vira dívida com juros altos, e essa parte do limite não volta.'],
  ['Rotativo', 'É a dívida que nasce quando você não paga a fatura inteira. Costuma ter um dos juros mais altos do mercado.'],
  ['Estorno', 'É o dinheiro devolvido quando uma compra é cancelada. Ele aparece como desconto na fatura.'],
  ['IOF', 'É um imposto do governo. Aparece em compras no exterior e quando a fatura atrasa ou é parcelada.'],
  ['Anuidade', 'É o preço que alguns bancos cobram para você ter o cartão. Vale ligar e pedir desconto.'],
]

function Explicacoes() {
  return (
    <>
      <ol className="regra">
        <li>Uma compra parcelada ocupa o limite pelo valor total logo no dia da compra.</li>
        <li>A cada fatura paga, volta para o limite o valor de uma parcela.</li>
        <li>
          Quanto está preso = valor da parcela × parcelas que ainda não foram pagas. Enquanto você não marcar que pagou esta
          fatura, a parcela dela também conta como presa.
        </li>
      </ol>
      <p>
        Por exemplo: uma compra em 6 vezes de R$ 100, que está na parcela 2 de 6. Faltam 4 parcelas depois desta. Antes de pagar a
        fatura, estão presos 5 × R$ 100 = R$ 500.
      </p>
      <h3>O que pode ser diferente no seu banco</h3>
      <ul className="comum">
        <li>O limite pode levar alguns dias para voltar depois do pagamento.</li>
        <li>Se você pagar só uma parte da fatura, só essa parte volta, e ainda há juros.</li>
        <li>Às vezes a primeira ou a última parcela tem alguns centavos de diferença.</li>
        <li>Quando uma compra parcelada é cancelada, o banco pode devolver tudo de uma vez ou mês a mês. Se ela foi cancelada, desmarque “Prende o limite”.</li>
        <li>Anuidade e seguro parcelados costumam ser cobrados mês a mês, sem prender o limite. Por isso ficam desmarcados.</li>
        <li>Alguns bancos dão um limite separado para compras parceladas.</li>
      </ul>
      <p>Na dúvida, vale o que aparece no aplicativo do seu banco.</p>
      <h3>O que cada palavra quer dizer</h3>
      <dl className="termos">
        {TERMOS.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}
      </dl>
    </>
  )
}
