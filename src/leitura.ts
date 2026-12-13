import { GlobalWorkerOptions, PasswordResponses, getDocument, type PDFDocumentProxy } from 'pdfjs-dist'
import urlDoLeitorDePdf from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { lerFatura } from './nucleo/leitor'
import { paginasDoPdf } from './nucleo/pdf'
import { consertarPalavra } from './nucleo/texto'
import type { Fatura, Pagina } from './nucleo/tipos'

GlobalWorkerOptions.workerSrc = urlDoLeitorDePdf
const recurso = (caminho: string) => new URL(`recursos/${caminho}`, document.baseURI).href

export class ErroDeLeitura extends Error {}

export interface Opcoes {
  aoAndar: (mensagem: string) => void
  /** Pede a senha do PDF. Devolve null se a pessoa desistir. */
  pedirSenha: (nomeDoArquivo: string, senhaErrada: boolean) => Promise<string | null>
  /** Lê o PDF como se fosse foto, quando o texto interno dele vem embaralhado. */
  comoImagem?: boolean
}

export interface Resultado {
  fatura: Fatura
  usouImagem: boolean
}

async function abrirPdf(arquivo: File, opcoes: Opcoes): Promise<PDFDocumentProxy> {
  const tarefa = getDocument({
    data: await arquivo.arrayBuffer(),
    cMapUrl: recurso('pdfjs/cmaps/'),
    standardFontDataUrl: recurso('pdfjs/standard_fonts/'),
    wasmUrl: recurso('pdfjs/wasm/'),
    iccUrl: recurso('pdfjs/iccs/'),
  })
  let desistiu = false
  tarefa.onPassword = (informar: (senha: string) => void, motivo: number) => {
    void opcoes.pedirSenha(arquivo.name, motivo === PasswordResponses.INCORRECT_PASSWORD).then((senha) => {
      if (senha === null) {
        desistiu = true
        void tarefa.destroy()
      } else informar(senha)
    })
  }
  try {
    return await tarefa.promise
  } catch {
    if (desistiu) throw new ErroDeLeitura('Este PDF tem senha. Para ler a fatura, escolha o arquivo de novo e informe a senha.')
    throw new ErroDeLeitura(`Não foi possível abrir "${arquivo.name}". Baixe a fatura de novo no aplicativo do banco e tente outra vez.`)
  }
}

async function desenharPaginas(pdf: PDFDocumentProxy): Promise<HTMLCanvasElement[]> {
  const telas: HTMLCanvasElement[] = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n)
    const vista = pagina.getViewport({ scale: 3 })
    const canvas = document.createElement('canvas')
    canvas.width = vista.width
    canvas.height = vista.height
    await pagina.render({ canvas, viewport: vista }).promise
    telas.push(canvas)
  }
  return telas
}

async function desenharFoto(arquivo: File): Promise<HTMLCanvasElement> {
  let foto: ImageBitmap
  try {
    foto = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  } catch {
    throw new ErroDeLeitura(`Não foi possível abrir a imagem "${arquivo.name}". Use uma foto em JPG ou PNG. No iPhone, um print da tela já sai em PNG.`)
  }
  // Letras pequenas são lidas melhor com a imagem ampliada; fotos enormes só deixam tudo lento.
  const escala = Math.min(3, Math.max(0.3, 2200 / foto.width))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(foto.width * escala)
  canvas.height = Math.round(foto.height * escala)
  const pincel = canvas.getContext('2d')!
  pincel.filter = 'grayscale(1) contrast(1.25)'
  pincel.drawImage(foto, 0, 0, canvas.width, canvas.height)
  foto.close()
  return canvas
}

async function reconhecer(telas: HTMLCanvasElement[], opcoes: Opcoes): Promise<Pagina[]> {
  const { createWorker, PSM } = await import('tesseract.js')
  let atual = 1
  const avisar = (parte: number) =>
    opcoes.aoAndar(`Lendo a imagem ${atual} de ${telas.length}: ${Math.round(parte * 100)}%`)
  opcoes.aoAndar('Preparando o leitor de imagens')
  const leitor = await createWorker('por', 1, {
    workerPath: recurso('tesseract/worker.min.js'),
    corePath: recurso('tesseract'),
    langPath: recurso('tesseract'),
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: (m) => { if (m.status === 'recognizing text') avisar(m.progress) },
  })
  try {
    await leitor.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, preserve_interword_spaces: '1' })
    const paginas: Pagina[] = []
    for (const tela of telas) {
      const { data } = await leitor.recognize(tela, { rotateAuto: true }, { blocks: true })
      const pedacos = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((linha) =>
        linha.words.filter((w) => w.confidence > 20).map((w) => ({
          texto: consertarPalavra(w.text),
          x: w.bbox.x0,
          largura: w.bbox.x1 - w.bbox.x0,
          // A altura da linha é mais estável que a de cada palavra.
          y: linha.bbox.y0,
          altura: linha.bbox.y1 - linha.bbox.y0,
        })),
      )))
      paginas.push({ largura: tela.width, pedacos })
      atual++
    }
    return paginas
  } finally {
    await leitor.terminate()
  }
}

/** Lê um PDF ou várias fotos da MESMA fatura. Nada sai do aparelho. */
export async function lerArquivos(arquivos: File[], opcoes: Opcoes): Promise<Resultado> {
  const paginas: Pagina[] = []
  let usouImagem = false
  for (const arquivo of arquivos) {
    const ehPdf = arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name)
    if (ehPdf) {
      opcoes.aoAndar('Abrindo a fatura')
      const pdf = await abrirPdf(arquivo, opcoes)
      const texto = await paginasDoPdf(pdf)
      const letras = texto.reduce((s, p) => s + p.pedacos.reduce((n, x) => n + x.texto.length, 0), 0)
      if (opcoes.comoImagem || letras < 60 * pdf.numPages) {
        usouImagem = true
        paginas.push(...(await reconhecer(await desenharPaginas(pdf), opcoes)))
      } else paginas.push(...texto)
      await pdf.loadingTask.destroy()
    } else if (arquivo.type.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(arquivo.name)) {
      usouImagem = true
      opcoes.aoAndar('Abrindo a imagem')
      paginas.push(...(await reconhecer([await desenharFoto(arquivo)], opcoes)))
    } else {
      throw new ErroDeLeitura(`"${arquivo.name}" não é PDF nem foto. Escolha a fatura em PDF, JPG ou PNG.`)
    }
  }
  return { fatura: lerFatura(paginas), usouImagem }
}
