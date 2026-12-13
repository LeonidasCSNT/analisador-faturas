import { useEffect, useMemo, useRef, useState } from 'react'
import { lerArquivos, ErroDeLeitura } from './leitura'
import { CATEGORIAS, chaveDoLugar } from './nucleo/categorias'
import { criarLancamento } from './nucleo/leitor'
import { resumir } from './nucleo/parcelas'
import type { Fatura, Lancamento, LinhaPendente } from './nucleo/tipos'
import { Editor, type Rascunho } from './telas/Editor'
import { Inicio } from './telas/Inicio'
import { Resultado } from './telas/Resultado'
import { PedidoDeSenha } from './telas/Senha'

const GUARDADO = 'fatura-explicada'

interface Estado {
  fatura: Fatura
  paga: boolean
  usouImagem: boolean
  exemplo: boolean
}
interface Guardado {
  estado: Estado | null
  regras: Record<string, string>
}

function buscarGuardado(): Guardado | null {
  try {
    return JSON.parse(localStorage.getItem(GUARDADO) ?? 'null') as Guardado | null
  } catch {
    return null
  }
}

/** Repõe as categorias que a pessoa já corrigiu para o mesmo lugar. */
function aplicarRegras(f: Fatura, regras: Record<string, string>): Fatura {
  return {
    ...f,
    lancamentos: f.lancamentos.map((l) => ({ ...l, categoria: regras[chaveDoLugar(l.descricao)] ?? l.categoria })),
  }
}

export function App() {
  const inicial = useRef(buscarGuardado())
  const [estado, setEstado] = useState<Estado | null>(inicial.current?.estado ?? null)
  const [regras, setRegras] = useState<Record<string, string>>(inicial.current?.regras ?? {})
  const [lembrar, setLembrar] = useState(inicial.current !== null)
  const [andamento, setAndamento] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [recado, setRecado] = useState('')
  const [rascunho, setRascunho] = useState<Rascunho | null>(null)
  const [senha, setSenha] = useState<{ nome: string; errada: boolean; responder: (s: string | null) => void } | null>(null)
  const arquivosLidos = useRef<File[]>([])

  useEffect(() => {
    try {
      if (lembrar) {
        const dados: Guardado = { estado: estado?.exemplo ? null : estado, regras }
        localStorage.setItem(GUARDADO, JSON.stringify(dados))
      } else localStorage.removeItem(GUARDADO)
    } catch {
      setRecado('O navegador não deixou guardar a fatura neste aparelho.')
    }
  }, [lembrar, estado, regras])

  useEffect(() => {
    if (!recado) return
    const t = setTimeout(() => setRecado(''), 6000)
    return () => clearTimeout(t)
  }, [recado])

  const resumo = useMemo(() => (estado ? resumir(estado.fatura, estado.paga) : null), [estado])

  async function abrir(arquivos: File[], opcoes: { exemplo?: boolean; comoImagem?: boolean } = {}) {
    if (arquivos.length === 0) return
    setErro(null)
    setAndamento('Abrindo a fatura')
    try {
      const { fatura, usouImagem } = await lerArquivos(arquivos, {
        comoImagem: opcoes.comoImagem,
        aoAndar: setAndamento,
        pedirSenha: (nome, errada) =>
          new Promise((resolver) => setSenha({ nome, errada, responder: (s) => { setSenha(null); resolver(s) } })),
      })
      if (fatura.lancamentos.length === 0 && fatura.naoReconhecidas.length === 0 && !usouImagem) {
        // O texto interno de alguns PDFs vem embaralhado. Nesse caso, lemos como foto.
        await abrir(arquivos, { ...opcoes, comoImagem: true })
        return
      }
      if (fatura.lancamentos.length === 0 && fatura.naoReconhecidas.length === 0) {
        throw new ErroDeLeitura(
          'Não encontramos compras neste arquivo. Se for foto, tente de novo com boa luz, sem sombra e com a folha reta, ou baixe a fatura em PDF no aplicativo do banco.',
        )
      }
      arquivosLidos.current = arquivos
      setEstado({ fatura: aplicarRegras(fatura, regras), paga: false, usouImagem, exemplo: opcoes.exemplo ?? false })
      window.scrollTo({ top: 0 })
    } catch (e) {
      if (!(e instanceof ErroDeLeitura)) console.error(e)
      setErro(e instanceof ErroDeLeitura ? e.message : 'A leitura parou no meio. Recarregue a página e tente de novo.')
    } finally {
      setAndamento(null)
    }
  }

  async function abrirExemplo() {
    const resposta = await fetch('./exemplos/ficticia-exemplo.pdf')
    await abrir([new File([await resposta.blob()], 'ficticia-exemplo.pdf', { type: 'application/pdf' })], { exemplo: true })
  }

  const mudarFatura = (muda: (f: Fatura) => Fatura) => setEstado((e) => e && { ...e, fatura: muda(e.fatura) })

  function mudarCategoria(l: Lancamento, categoria: string) {
    const chave = chaveDoLugar(l.descricao)
    const iguais = estado!.fatura.lancamentos.filter((x) => chaveDoLugar(x.descricao) === chave).length
    mudarFatura((f) => ({
      ...f,
      lancamentos: f.lancamentos.map((x) => (chaveDoLugar(x.descricao) === chave ? { ...x, categoria } : x)),
    }))
    setRegras((r) => ({ ...r, [chave]: categoria }))
    const nome = CATEGORIAS.find((c) => c.id === categoria)!.nome
    setRecado(iguais > 1 ? `${iguais} compras de ${l.descricao} foram para ${nome}.` : `${l.descricao} foi para ${nome}.`)
  }

  function salvarRascunho(r: Rascunho) {
    const base = criarLancamento({
      data: r.data, descricao: r.descricao, parcela: r.parcela, origem: r.origem,
      valor: r.tipo === 'estorno' || r.tipo === 'pagamento' ? -r.valor! : r.valor!,
      internacional: r.internacional,
    })
    // O que a pessoa escolheu no formulário vale mais que o palpite da leitura.
    const pronto: Lancamento = {
      ...base, id: r.id ?? base.id, tipo: r.tipo, categoria: r.categoria, avisos: [],
      valor: r.tipo === 'estorno' || r.tipo === 'pagamento' ? -r.valor! : r.valor!,
      contaNoLimite: r.parcela !== null && r.contaNoLimite && (r.tipo === 'compra' || r.tipo === 'encargo'),
    }
    mudarFatura((f) => ({
      ...f,
      lancamentos: r.id ? f.lancamentos.map((l) => (l.id === r.id ? pronto : l)) : [...f.lancamentos, pronto],
      naoReconhecidas: f.naoReconhecidas.filter((p) => p.id !== r.pendenteId),
      futuras: f.futuras.filter((p) => p.id !== r.pendenteId),
    }))
    setRascunho(null)
    setRecado(r.id ? 'Lançamento corrigido.' : 'Lançamento incluído.')
  }

  function apagar(id: string) {
    mudarFatura((f) => ({ ...f, lancamentos: f.lancamentos.filter((l) => l.id !== id) }))
    setRascunho(null)
    setRecado('Lançamento apagado.')
  }

  const editar = (l: Lancamento) => setRascunho({ ...l, valor: Math.abs(l.valor) })
  const incluir = (p?: LinhaPendente) =>
    setRascunho({
      id: null, pendenteId: p?.id, origem: p?.texto ?? '', internacional: false, contaNoLimite: true,
      data: p?.palpite.data ?? '', descricao: p?.palpite.descricao ?? '', parcela: p?.palpite.parcela ?? null,
      valor: p?.palpite.valor != null ? Math.abs(p.palpite.valor) : null,
      tipo: p?.palpite.valor != null && p.palpite.valor < 0 ? 'estorno' : 'compra',
      categoria: 'outros',
    })

  function apagarTudo() {
    setLembrar(false)
    setRegras({})
    setEstado(null)
    arquivosLidos.current = []
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      {estado && resumo ? (
        <Resultado
          {...estado}
          resumo={resumo}
          lembrar={lembrar}
          lendo={andamento}
          erro={erro}
          aoLembrar={setLembrar}
          aoMarcarPaga={(paga) => setEstado({ ...estado, paga })}
          aoMudarDados={(d) => mudarFatura((f) => ({ ...f, ...d }))}
          aoMudarCategoria={mudarCategoria}
          aoEditar={editar}
          aoIncluir={incluir}
          aoIgnorar={(id) => mudarFatura((f) => ({ ...f, naoReconhecidas: f.naoReconhecidas.filter((p) => p.id !== id) }))}
          aoContarNoLimite={(id, conta) =>
            mudarFatura((f) => ({ ...f, lancamentos: f.lancamentos.map((l) => (l.id === id ? { ...l, contaNoLimite: conta } : l)) }))}
          aoLerComoImagem={
            !estado.usouImagem && arquivosLidos.current.length > 0
              ? () => void abrir(arquivosLidos.current, { comoImagem: true, exemplo: estado.exemplo })
              : undefined
          }
          aoTrocar={() => { setErro(null); setEstado(null); window.scrollTo({ top: 0 }) }}
          aoApagarTudo={apagarTudo}
        />
      ) : (
        <Inicio andamento={andamento} erro={erro} aoEscolher={(a) => void abrir(a)} aoVerExemplo={() => void abrirExemplo()} />
      )}
      {rascunho && (
        <Editor rascunho={rascunho} aoSalvar={salvarRascunho} aoApagar={apagar} aoFechar={() => setRascunho(null)} />
      )}
      {senha && <PedidoDeSenha key={String(senha.errada)} {...senha} />}
      <p className="recado" role="status">{recado}</p>
    </>
  )
}
