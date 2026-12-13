import { categoriaDoBanco, sugerirCategoria } from './categorias'
import { emOrdemDeLeitura, montarLinhas, type Linha } from './linhas'
import { lerDataComAno, lerDataNoInicio, lerValores, limparDescricao, semAcento, separarParcela } from './texto'
import type { Centavos, Data, Fatura, Lancamento, LinhaPendente, Pagina, TipoLancamento } from './tipos'

const BANCOS: [string, RegExp][] = [
  ['Nubank', /nubank|nu pagamentos/g],
  ['Itaú', /\bitau|itaucard|credicard/g],
  ['Bradesco', /bradesco|bradescard/g],
  ['Santander', /santander/g],
  ['Banco do Brasil', /banco do brasil|ourocard/g],
  ['Caixa', /caixa economica|cartoes caixa|\bcaixa\b/g],
]

function acharBanco(texto: string): string | null {
  const t = semAcento(texto)
  let melhor: string | null = null
  let maior = 0
  for (const [nome, padrao] of BANCOS) {
    const n = t.match(padrao)?.length ?? 0
    if (n > maior) [melhor, maior] = [nome, n]
  }
  return melhor
}

/**
 * Procura o dado que acompanha um rótulo: na mesma célula, na célula ao lado
 * ou embaixo dele (quando a fatura usa uma tabelinha com os títulos em cima).
 */
function dadoDoRotulo<T>(linhas: Linha[], rotulo: RegExp, ler: (s: string) => T | null, evitar?: RegExp): T | null {
  for (let i = 0; i < linhas.length; i++) {
    const { celulas } = linhas[i]
    for (let j = 0; j < celulas.length; j++) {
      const t = semAcento(celulas[j].texto)
      const m = rotulo.exec(t)
      if (!m || evitar?.test(t)) continue
      // semAcento preserva o tamanho nos textos usuais (um caractere acentuado vira um sem acento).
      const naMesma = ler(celulas[j].texto.slice(m.index + m[0].length))
      if (naMesma !== null) return naMesma
      const vizinha = celulas[j + 1]
      if (vizinha && !/^[A-Za-zÀ-ú]{2,}/.test(vizinha.texto.replace(/^R\$/, ''))) {
        const aoLado = ler(vizinha.texto)
        if (aoLado !== null) return aoLado
      }
      const centro = (celulas[j].x0 + celulas[j].x1) / 2
      for (const abaixo of linhas.slice(i + 1, i + 4)) {
        const candidata = abaixo.celulas.find(
          (c) => (c.x0 <= centro && c.x1 >= centro) || (c.x0 < celulas[j].x1 && c.x1 > celulas[j].x0),
        )
        const embaixo = candidata && ler(candidata.texto)
        if (embaixo !== null && embaixo !== undefined) return embaixo
      }
    }
  }
  return null
}

const primeiroValor = (s: string): Centavos | null => {
  const v = lerValores(s).find((x) => !x.estrangeiro)
  return v && v.centavos > 0 ? v.centavos : null
}

const ROTULOS_TOTAL = [
  /total (desta|da sua|da|dessa) fatura/, /(valor|total) a pagar/, /valor (total )?(desta|da sua|da) fatura/,
  /fatura.*(no )?valor de/, /pagamento total/, /valor total/, /\btotal\b/,
]
const ROTULOS_LIMITE = [
  /limite total( de credito| do cartao)?( de credito)?/, /limite (de credito )?(do cartao|unico|global)( de credito)?/, /limite de credito/, /seu limite/,
]

function acharTotal(linhas: Linha[]) {
  const evitar = /anterior|proxim|minimo|parcelad|financiad|limite|juros|encargo|cet\b|nacional|internacional|compras|lancamentos|credito/
  for (const r of ROTULOS_TOTAL) {
    const v = dadoDoRotulo(linhas, r, primeiroValor, evitar)
    if (v !== null) return v
  }
  return null
}
function acharLimite(linhas: Linha[]) {
  for (const r of ROTULOS_LIMITE) {
    const v = dadoDoRotulo(linhas, r, primeiroValor, /disponivel|utilizado|saque|retirada|usado|emergencial/)
    if (v !== null) return v
  }
  return null
}
function acharVencimento(linhas: Linha[]): Data | null {
  return dadoDoRotulo(linhas, /vencimento|vence (em|dia)/, lerDataComAno, /proxim|contrato/)
}

const SECAO_FUTURA = /proximas? faturas?|parcelas? futuras|lancamentos futuros|parcelas a vencer|compras a faturar/
const SECAO_ATUAL =
  /^(lancamentos|transacoes|transacao|pagamentos?|compras|despesas|historico|detalhamento|extrato|encargos|parcelamentos|demonstrativo|movimentac|servicos|produtos|anuidade|iof)\b/
const RESUMO =
  /^(saldo\b|(sub)?total (da|de|desta|deste|dos|das|do|a pagar|geral|para|parcial|nacional|internacional|r\$)|sub ?total|limite|pagamento minimo|valor (total|minimo|a pagar)|vencimento|fechamento|melhor dia)/

const ENCARGO =
  /\bjuros\b|\bmulta\b|\bmora\b|\bencargos?\b|\biof\b|\banuidade\b|\brotativo\b|\btarifa\b|parcelam(ento)? (de |da )?fatura|\bsaque\b|avaliacao emergencial|credito emergencial/
const ESTORNO = /\bestorno|\bcancelament|\bcancelad|\bdevoluc|\breembolso|\bcredito (de|por|ref)|\bdesconto\b/
const PAGAMENTO = /^pag\b(?!\s*\*)|\b(?:pagamentos?|pagto|pgto)\b(?!\s*\*)/
const PAGAMENTO_CERTO =
  /^(?:pagamentos?|pagto|pgto|pag)\b\.?(?!\s*\*).*(recebid|efetuad|obrigad|fatura|\bdeb|boleto|\bpix\b|c\/c|conta)|^pagamento em \d/

export function classificar(descricao: string, valor: Centavos): { tipo: TipoLancamento; valor: Centavos } {
  const t = semAcento(descricao)
  if (PAGAMENTO_CERTO.test(t) || (valor < 0 && PAGAMENTO.test(t) && !ESTORNO.test(t))) return { tipo: 'pagamento', valor: -Math.abs(valor) }
  if (ESTORNO.test(t) || valor < 0) return { tipo: 'estorno', valor: -Math.abs(valor) }
  return { tipo: ENCARGO.test(t) ? 'encargo' : 'compra', valor }
}

let contador = 0
// O trecho aleatório evita repetir o id de um lançamento guardado numa visita anterior.
export const novoId = (prefixo: string) => `${prefixo}${++contador}-${Math.random().toString(36).slice(2, 8)}`

/** Cria um lançamento completo a partir dos dados básicos. Usado pela leitura e pela inclusão manual. */
export function criarLancamento(dados: {
  data: string
  descricao: string
  valor: Centavos
  parcela: Lancamento['parcela']
  origem: string
  internacional?: boolean
  avisos?: string[]
}): Lancamento {
  const { tipo, valor } = classificar(dados.descricao, dados.valor)
  const t = semAcento(dados.descricao)
  const avisos = [...(dados.avisos ?? [])]
  if (tipo === 'estorno' && dados.valor > 0) {
    avisos.push('A fatura não traz o sinal de menos. Pelo nome, entendemos que é um valor devolvido.')
  }
  let contaNoLimite = dados.parcela !== null && (tipo === 'compra' || tipo === 'encargo')
  if (contaNoLimite && /anuidade|seguro/.test(t)) {
    contaNoLimite = false
    avisos.push('Cobrança mensal que costuma não prender o limite. Ficou fora da conta.')
  }
  if (contaNoLimite && /parcelam(ento)? (de |da )?fatura/.test(t)) {
    avisos.push('Fatura antiga parcelada. Alguns bancos contam esse valor no limite de outro jeito.')
  }
  return {
    id: novoId('l'),
    data: dados.data,
    descricao: dados.descricao,
    valor,
    tipo,
    parcela: dados.parcela,
    contaNoLimite,
    internacional: dados.internacional ?? false,
    categoria: tipo === 'encargo' ? 'taxas' : sugerirCategoria(dados.descricao),
    avisos,
    origem: dados.origem,
  }
}

const temNome = (s: string) => (s.match(/[A-Za-zÀ-ú]/g)?.length ?? 0) >= 2

export function lerFatura(paginas: Pagina[]): Fatura {
  const todas = paginas.map((p) => ({ largura: p.largura, linhas: montarLinhas(p.pedacos) }))
  const inteiras = todas.flatMap((p) => p.linhas)
  const textoLido = inteiras.map((l) => l.texto)

  const lancamentos: Lancamento[] = []
  const naoReconhecidas: LinhaPendente[] = []
  const futuras: LinhaPendente[] = []
  let emFuturas = false
  /** Posição do real quando a fatura tem colunas em dólar e em real. */
  let realPrimeiro: boolean | null = null

  const pendente = (texto: string, motivo: string, p: Partial<LinhaPendente['palpite']> = {}): LinhaPendente => ({
    id: novoId('p'), texto, motivo, palpite: { data: '', descricao: '', valor: null, parcela: null, ...p },
  })

  for (const pagina of todas) {
    const linhas = emOrdemDeLeitura(pagina.linhas, pagina.largura)
    let distancia = Infinity // linhas desde o último lançamento
    for (let i = 0; i < linhas.length; i++) {
      const texto = linhas[i].texto.trim()
      const t = semAcento(texto)
      const valores = lerValores(texto)
      const inicio = lerDataNoInicio(texto)
      distancia++

      // Um título de seção pode trazer o subtotal na mesma linha ("Compras nacionais 1.234,56").
      if (!inicio && emFuturas && SECAO_ATUAL.test(t) && !SECAO_FUTURA.test(t)) emFuturas = false
      if (!inicio && valores.length === 0) {
        if (SECAO_FUTURA.test(t)) { emFuturas = true; distancia = Infinity; continue }
        if (SECAO_ATUAL.test(t)) distancia = Infinity
        const dolar = t.search(/us\$|u\$s|dolar/)
        const real = t.search(/(?<!u)r\$|\breais\b|\breal\b/)
        if (dolar >= 0 && real >= 0) realPrimeiro = real < dolar
        // O Itaú imprime "SUPERMERCADO .SAO PAULO" na linha abaixo da compra.
        const ultimo = lancamentos.at(-1)
        if (distancia === 1 && ultimo?.categoria === 'outros') {
          const dica = categoriaDoBanco(texto)
          if (dica) ultimo.categoria = dica
        }
        continue
      }

      if (!inicio) {
        const noMeioDaLista = distancia <= 3 && !emFuturas
        const reais = valores.filter((v) => !v.estrangeiro)
        const nome = reais.length ? limparDescricao(texto.slice(0, reais[0].inicio)) : ''
        if (noMeioDaLista && reais.length && reais[0].centavos !== 0 && temNome(nome) && !RESUMO.test(t) &&
            !/cotacao|convers|dolar|taxa/.test(t)) {
          naoReconhecidas.push(pendente(texto, 'Tem um valor, mas não tem data.', { descricao: nome, valor: reais.at(-1)!.centavos }))
        }
        continue
      }

      let { resto } = inicio
      let origem = texto
      let valoresDoResto = lerValores(resto)
      const semValorLimpo = limparDescricao(resto)
      if (RESUMO.test(semAcento(semValorLimpo))) continue
      if (valoresDoResto.length === 0) {
        if (!temNome(resto)) continue
        // Às vezes o valor cai sozinho na linha de baixo.
        const seguinte = linhas[i + 1]?.texto.trim() ?? ''
        const valorSozinho = lerValores(seguinte)
        if (valorSozinho.length && !temNome(seguinte.replace(/R\$/g, '')) && !lerDataNoInicio(seguinte)) {
          resto = `${resto} ${seguinte}`
          origem = `${texto} ${seguinte}`
          valoresDoResto = lerValores(resto)
          i++
        } else {
          const { descricao, parcela } = separarParcela(resto)
          const periodo = /^(a|ate|e)\s+\d{1,2}/.test(semAcento(resto))
          if (!periodo && distancia < 40 && !emFuturas) {
            naoReconhecidas.push(pendente(texto, 'Tem data, mas não achamos o valor.', { data: inicio.data, descricao, parcela }))
          }
          continue
        }
      }

      const { descricao, parcela } = separarParcela(resto.slice(0, valoresDoResto[0].inicio))
      if (!temNome(descricao)) {
        if (distancia > 3 || emFuturas) continue // datas e valores do quadro de resumo
        naoReconhecidas.push(pendente(origem, 'Tem data e valor, mas não achamos o nome da compra.', {
          data: inicio.data, valor: valoresDoResto.at(-1)!.centavos, parcela,
        }))
        continue
      }
      const emReal = valoresDoResto.filter((v) => !v.estrangeiro)
      if (emReal.length === 0) {
        naoReconhecidas.push(pendente(origem, 'Só achamos o valor em moeda estrangeira. Informe o valor em reais.', {
          data: inicio.data, descricao, parcela,
        }))
        continue
      }
      // Com duas colunas (dólar e real), vale a do real; sem saber a ordem, a última é a mais comum.
      const escolhido = emReal.length > 1 && realPrimeiro ? emReal[0] : emReal.at(-1)!
      const outros = valoresDoResto.filter((v) => v !== escolhido && v.centavos !== 0)
      if (escolhido.centavos === 0 && outros.length === 0) continue
      const avisos: string[] = []
      if (emReal.length > 1 && realPrimeiro === null && outros.length > 0) {
        avisos.push('A linha tem mais de um valor. Usamos o último; confira.')
      }
      if (emFuturas) {
        futuras.push(pendente(origem, 'O banco listou esta parcela em "próximas faturas".', {
          data: inicio.data, descricao, parcela, valor: escolhido.centavos,
        }))
        continue
      }
      distancia = 0
      lancamentos.push(criarLancamento({
        data: inicio.data, descricao, valor: escolhido.centavos, parcela, origem, avisos,
        internacional: outros.length > 0 && (realPrimeiro !== null || outros.some((v) => v.estrangeiro)),
      }))
    }
  }

  const vistos = new Set<string>()
  for (const l of lancamentos) {
    const chave = `${l.data}|${l.descricao}|${l.valor}|${l.parcela?.atual}/${l.parcela?.total}`
    if (vistos.has(chave)) l.avisos.push('Há outro lançamento igual a este. Se for repetição da leitura, apague um deles.')
    vistos.add(chave)
  }

  return {
    banco: acharBanco(textoLido.join('\n')),
    vencimento: acharVencimento(inteiras),
    total: acharTotal(inteiras),
    limiteTotal: acharLimite(inteiras),
    lancamentos, naoReconhecidas, futuras, textoLido,
  }
}
