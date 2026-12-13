/** Todo valor em dinheiro é guardado em centavos inteiros, para não haver erro de arredondamento. */
export type Centavos = number

export type TipoLancamento = 'compra' | 'estorno' | 'pagamento' | 'encargo'

export interface Parcela {
  atual: number
  total: number
}

export interface Lancamento {
  id: string
  /** Dia e mês como impressos na fatura, ex.: "03/10". */
  data: string
  descricao: string
  /** Positivo aumenta a fatura; negativo diminui (estorno ou pagamento). */
  valor: Centavos
  tipo: TipoLancamento
  parcela: Parcela | null
  /** Se as parcelas que faltam entram na conta do limite preso. */
  contaNoLimite: boolean
  internacional: boolean
  categoria: string
  /** Avisos de leitura que pedem conferência da pessoa. */
  avisos: string[]
  /** Linha lida da fatura, para conferência. */
  origem: string
}

export interface LinhaPendente {
  id: string
  texto: string
  motivo: string
  /** Palpite usado para preencher o formulário quando a pessoa decide incluir a linha. */
  palpite: { data: string; descricao: string; valor: Centavos | null; parcela: Parcela | null }
}

export interface Data {
  ano: number
  mes: number
  dia: number
}

export interface Fatura {
  banco: string | null
  vencimento: Data | null
  total: Centavos | null
  limiteTotal: Centavos | null
  lancamentos: Lancamento[]
  naoReconhecidas: LinhaPendente[]
  /** Parcelas listadas pelo banco como sendo de próximas faturas; não entram na fatura atual. */
  futuras: LinhaPendente[]
  textoLido: string[]
}

/** Pedaço de texto com posição na página, vindo do PDF ou do reconhecimento de imagem. */
export interface Pedaco {
  texto: string
  x: number
  /** Cresce de cima para baixo. */
  y: number
  largura: number
  altura: number
}

export interface Pagina {
  largura: number
  pedacos: Pedaco[]
}
