import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { Pagina } from './tipos'

/** Extrai o texto de cada página do PDF com a posição de cada pedaço. */
export async function paginasDoPdf(pdf: PDFDocumentProxy): Promise<Pagina[]> {
  const paginas: Pagina[] = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n)
    const vista = pagina.getViewport({ scale: 1 })
    const [a, b, c, d, e, f] = vista.transform
    const conteudo = await pagina.getTextContent()
    const pedacos = conteudo.items.flatMap((item) => {
      if (!('str' in item) || item.str.trim() === '') return []
      const [, , tc, td, tx, ty] = item.transform as number[]
      const altura = item.height || Math.hypot(tc, td)
      return [{ texto: item.str, x: a * tx + c * ty + e, y: b * tx + d * ty + f - altura, largura: item.width, altura }]
    })
    paginas.push({ largura: vista.width, pedacos })
  }
  return paginas
}
