// Faturas inventadas, usadas nos testes e no botão "Ver exemplo".
// Cada modelo imita um JEITO de organizar a fatura (colunas, sinais, parcelas), não o visual de um banco.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const L = 595
const A = 842

async function documento() {
  const pdf = await PDFDocument.create()
  pdf.setCreationDate(new Date(0))
  pdf.setModificationDate(new Date(0))
  const fonte = await pdf.embedFont(StandardFonts.Helvetica)
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold)
  let pagina = pdf.addPage([L, A])
  return {
    pdf,
    novaPagina() { pagina = pdf.addPage([L, A]) },
    /** y conta de cima para baixo. */
    texto(t, x, y, { tam = 9, forte = false, direita = false } = {}) {
      const f = forte ? negrito : fonte
      const px = direita ? x - f.widthOfTextAtSize(t, tam) : x
      pagina.drawText(t, { x: px, y: A - y, size: tam, font: f, color: rgb(0.1, 0.1, 0.12) })
    },
  }
}

const AVISO = 'DOCUMENTO FICTICIO - dados inventados para teste'

/** Fatura completa usada no exemplo do aplicativo. */
export const EXEMPLO = {
  pagamentos: [['10/12', 'PAGAMENTO RECEBIDO', '-1.950,00']],
  compras: [
    ['05/12', 'SUPERMERCADO BOM VIZINHO', '412,35'],
    ['08/12', 'PADARIA PAO DOURADO', '38,90'],
    ['09/12', 'DROGARIA VIDA LEVE', '86,40'],
    ['10/12', 'AUTO POSTO ESTRELA', '220,00'],
    ['11/12', 'IFOOD *CANTINA DA NONA', '74,80'],
    ['12/12', 'NETFLIX.COM', '44,90'],
    ['13/12', 'CINEMA CENTRAL', '62,00'],
    ['14/12', 'UBER *TRIP', '23,45'],
    ['15/12', 'ENEL CONTA DE LUZ', '187,60'],
    ['16/12', 'ZXQ COMERCIO LTDA', '45,00'],
    ['20/12', 'LOJA DA ESQUINA', ''], // sem valor de propósito
  ],
  parceladas: [
    ['03/10', 'MAGAZINE ESTRELA GELADEIRA 03/10', '289,90'],
    ['20/09', 'OTICA BOA VISTA 04/06', '95,00'],
    ['18/11', 'BRISA VIAGENS 02/12', '150,00'],
    ['10/08', 'SAPATARIA PASSO FIRME 05/05', '79,90'],
    ['02/12', 'ESCOLA DE IDIOMAS AURORA 01/04', '210,00'],
  ],
  outros: [
    ['16/12', 'AMAZON MARKETPLACE US$ 10,00', '55,20'],
    ['16/12', 'IOF COMPRA INTERNACIONAL', '1,93'],
    ['17/12', 'ANUIDADE PARCELA 03/12', '25,00'],
    ['18/12', 'ESTORNO DROGARIA VIDA LEVE', '-30,00'],
  ],
  futuras: [
    ['03/10', 'MAGAZINE ESTRELA GELADEIRA 04/10', '289,90'],
    ['20/09', 'OTICA BOA VISTA 05/06', '95,00'],
    ['18/11', 'BRISA VIAGENS 03/12', '150,00'],
    ['02/12', 'ESCOLA DE IDIOMAS AURORA 02/04', '210,00'],
  ],
}

export async function exemplo() {
  const d = await documento()
  d.texto('Banco Exemplo', 40, 50, { tam: 18, forte: true })
  d.texto(AVISO, 40, 66, { tam: 8 })
  const quadro = [
    ['Vencimento', '10/01/2027', 40],
    ['Total desta fatura', 'R$ 2.104,33', 180],
    ['Limite total de crédito', 'R$ 8.000,00', 340],
  ]
  for (const [rotulo, valor, x] of quadro) {
    d.texto(rotulo, x, 100, { tam: 10 })
    d.texto(valor, x, 118, { tam: 13, forte: true })
  }
  let y = 155
  const lista = (titulo, linhas) => {
    d.texto(titulo, 40, y, { tam: 11, forte: true })
    y += 17
    for (const [data, nome, valor] of linhas) {
      d.texto(data, 40, y)
      d.texto(nome, 90, y)
      if (valor) d.texto(valor, 520, y, { direita: true })
      y += 16
    }
    y += 10
  }
  lista('Pagamentos', EXEMPLO.pagamentos)
  lista('Compras à vista', EXEMPLO.compras)
  lista('Compras parceladas', EXEMPLO.parceladas)
  lista('Lançamentos internacionais, encargos e créditos', EXEMPLO.outros)
  lista('Parcelas das próximas faturas', EXEMPLO.futuras)
  return d.pdf.save()
}

/** Mês por extenso, "Parcela 2/6" no nome, sinal de menos antes de R$. */
export async function modeloNubank() {
  const d = await documento()
  d.texto(AVISO, 40, 30, { tam: 8 })
  d.texto('Nubank: esta é a sua fatura de janeiro, no valor de', 40, 60, { tam: 12 })
  d.texto('R$ 1.020,40', 40, 80, { tam: 16, forte: true })
  d.texto('Data de vencimento: 10 JAN 2027', 40, 100)
  d.texto('Limite total do cartão de crédito: R$ 5.000,00', 40, 116)
  d.texto('Próximas faturas', 40, 150, { forte: true })
  d.texto('Total da próxima fatura', 40, 164)
  d.texto('R$ 300,00', 520, 164, { direita: true })
  d.novaPagina()
  d.texto('TRANSAÇÕES DE 03 DEZ A 03 JAN', 40, 60, { forte: true })
  d.texto('VALORES EM R$', 520, 60, { direita: true })
  const linhas = [
    ['05 DEZ', 'Pagamento em 05 DEZ', '-R$ 900,00'],
    ['06 DEZ', '•••• 1234 Mercado Livre - Parcela 2/6', 'R$ 150,20'],
    ['07 DEZ', '•••• 1234 Supermercado Horizonte', 'R$ 500,00'],
    ['08 DEZ', '•••• 1234 Dl*Google Youtube', 'R$ 20,20'],
    ['09 DEZ', '•••• 1234 Loja Azul Claro - Parcela 10/10', 'R$ 400,00'],
    ['12 DEZ', 'Estorno de Supermercado Horizonte', '-R$ 50,00'],
  ]
  linhas.forEach(([a, b, c], i) => {
    const y = 84 + i * 18
    d.texto(a, 40, y)
    d.texto(b, 100, y)
    d.texto(c, 520, y, { direita: true })
  })
  return d.pdf.save()
}

/** Duas listas lado a lado, parcela colada no nome, classificação na linha de baixo, seção de próximas faturas. */
export async function modeloItau() {
  const d = await documento()
  d.texto(AVISO, 40, 30, { tam: 8 })
  d.texto('Itaú Cartões', 40, 50, { forte: true })
  d.texto('Total desta fatura', 40, 76)
  d.texto('Vencimento', 200, 76)
  d.texto('Limite total de crédito', 340, 76)
  d.texto('R$ 1.100,00', 40, 90)
  d.texto('10/01/2027', 200, 90)
  d.texto('12.000,00', 340, 90)
  d.texto('Limite disponível de crédito', 340, 110)
  d.texto('7.000,00', 340, 122)
  const t = { tam: 7 }
  const item = (x, y, data, nome, valor, classe) => {
    d.texto(data, x, y, t)
    d.texto(nome, x + 34, y, t)
    d.texto(valor, x + 235, y, { ...t, direita: true })
    if (classe) d.texto(classe, x + 34, y + 9, t)
  }
  d.texto('Pagamentos efetuados', 40, 160, t)
  item(40, 172, '10/12', 'PAGAMENTO PIX', '- 800,00')
  d.texto('Lançamentos: compras e saques', 40, 200, t)
  item(40, 214, '15/11', 'MERCADOLIVRE*LOJAX02/06', '200,00', 'DIVERSOS .SAO PAULO')
  item(40, 234, '05/12', 'JB COMERCIO', '350,00', 'SUPERMERCADO .CAMPINAS')
  item(40, 254, '06/12', 'CANTINHO DO SABOR', '50,00', 'ALIMENTAÇÃO .CAMPINAS')
  d.texto('Lançamentos: compras e saques', 320, 160, t)
  item(320, 172, '08/12', 'MOVEIS SERRA 08/12', '450,00', 'MORADIA .SAO PAULO')
  item(320, 192, '09/12', 'POSTO SERRANO', '50,00', 'VEÍCULOS .SAO PAULO')
  d.texto('Compras parceladas - próximas faturas', 320, 214, t)
  item(320, 228, '15/11', 'MERCADOLIVRE*LOJAX03/06', '200,00')
  item(320, 248, '08/12', 'MOVEIS SERRA 09/12', '450,00')
  d.texto('Próxima fatura', 320, 268, t)
  d.texto('650,00', 555, 268, { ...t, direita: true })
  return d.pdf.save()
}

/** Parcela no meio da linha, cidade depois, colunas US$ e R$, crédito com menos no fim. */
export async function modeloBradesco() {
  const d = await documento()
  d.texto(AVISO, 40, 30, { tam: 8 })
  d.texto('Bradesco Cartões', 40, 50, { forte: true })
  d.texto('Total da fatura', 40, 76)
  d.texto('R$ 830,00', 160, 76)
  d.texto('Vencimento', 40, 92)
  d.texto('10/01/2027', 160, 92)
  d.texto('Limite de crédito', 40, 108)
  d.texto('R$ 6.000,00', 160, 108)
  d.texto('Data', 40, 150)
  d.texto('Histórico de Lançamentos', 90, 150)
  d.texto('Cidade', 300, 150)
  d.texto('US$', 440, 150, { direita: true })
  d.texto('R$', 520, 150, { direita: true })
  const linhas = [
    ['10/12', 'PAGTO. POR DEB EM C/C', '', '', '', '700,00-'],
    ['02/11', 'LOJA MODELO', '03/08', 'SAO PAULO', '', '120,00'],
    ['05/12', 'FARMACIA CENTRAL', '', 'OSASCO', '', '80,00'],
    ['06/12', 'HOTEL LISBOA', '', 'LISBOA', '100,00', '550,00'],
    ['07/12', 'ANUIDADE DIFERENCIADA', '04/12', '', '', '30,00'],
    ['08/12', 'LOJA DO BAIRRO', '', 'OSASCO', '', '50,00'],
  ]
  linhas.forEach(([data, nome, parcela, cidade, usd, real], i) => {
    const y = 170 + i * 16
    d.texto(data, 40, y)
    d.texto(nome, 90, y)
    if (parcela) d.texto(parcela, 250, y)
    if (cidade) d.texto(cidade, 300, y)
    if (usd) d.texto(usd, 440, y, { direita: true })
    d.texto(real, 520, y, { direita: true })
  })
  return d.pdf.save()
}

/** Número antes da data, parcela em coluna própria, R$ antes de US$. */
export async function modeloSantander() {
  const d = await documento()
  d.texto(AVISO, 40, 30, { tam: 8 })
  d.texto('Santander', 40, 50, { forte: true })
  d.texto('Total a Pagar', 40, 76)
  d.texto('Vencimento', 200, 76)
  d.texto('Seu limite é', 340, 76)
  d.texto('R$ 655,00', 40, 92)
  d.texto('10/01/2027', 200, 92)
  d.texto('R$ 4.000,00', 340, 92)
  d.texto('Compra', 40, 140)
  d.texto('Data', 80, 140)
  d.texto('Descrição', 130, 140)
  d.texto('Parcela', 330, 140)
  d.texto('R$', 460, 140, { direita: true })
  d.texto('US$', 530, 140, { direita: true })
  const linhas = [
    ['', '10/12', 'PAGAMENTO DE FATURA-INTERNET', '', '-500,00', ''],
    ['2', '11/10', 'CASA DOS MOVEIS', '03/05', '300,00', ''],
    ['3', '12/12', 'RESTAURANTE SOL', '', '75,00', ''],
    ['', '13/12', 'BOOK STORE NY', '', '280,00', '50,00'],
  ]
  linhas.forEach(([n, data, nome, parcela, real, usd], i) => {
    const y = 158 + i * 16
    if (n) d.texto(n, 66, y)
    d.texto(data, 80, y)
    d.texto(nome, 130, y)
    if (parcela) d.texto(parcela, 330, y)
    d.texto(real, 460, y, { direita: true })
    if (usd) d.texto(usd, 530, y, { direita: true })
  })
  return d.pdf.save()
}

/** "PARC 03/10" no nome, cidade e país, "R$" antes do valor. */
export async function modeloBB() {
  const d = await documento()
  d.texto(AVISO, 40, 30, { tam: 8 })
  d.texto('Banco do Brasil - Ourocard', 40, 50, { forte: true })
  d.texto('Vencimento 10/01/2027', 40, 76)
  d.texto('Total da fatura R$ 410,00', 200, 76)
  d.texto('Limite único R$ 3.500,00', 380, 76)
  const linhas = [
    ['10/12', 'PGTO DEBITO CONTA 1234', 'BR', 'R$ -600,00'],
    ['01/12', 'SALDO FATURA ANTERIOR', 'BR', 'R$ 600,00'],
    ['15/10', 'LOJA AURORA PARC 03/10 CURITIBA', 'BR', 'R$ 90,00'],
    ['06/12', 'HORTIFRUTI VERDE CURITIBA', 'BR', 'R$ 320,00'],
  ]
  linhas.forEach(([a, b, c, v], i) => {
    const y = 130 + i * 16
    d.texto(a, 40, y)
    d.texto(b, 90, y)
    d.texto(c, 360, y)
    d.texto(v, 520, y, { direita: true })
  })
  return d.pdf.save()
}

/** "02 DE 06" e letra D (débito) ou C (crédito) depois do valor. */
export async function modeloCaixa() {
  const d = await documento()
  d.texto(AVISO, 40, 30, { tam: 8 })
  d.texto('Cartões CAIXA', 40, 50, { forte: true })
  d.texto('VENCIMENTO', 40, 76)
  d.texto('VALOR TOTAL DESTA FATURA', 160, 76)
  d.texto('LIMITE TOTAL', 400, 76)
  d.texto('10/01/2027', 40, 90)
  d.texto('R$ 265,00', 160, 90)
  d.texto('R$ 2.500,00', 400, 90)
  const linhas = [
    ['10/12', 'OBRIGADO PELO PAGAMENTO', '', '450,00C'],
    ['20/11', 'LOJA PRIMAVERA 02 DE 06', 'BRASILIA', '115,00D'],
    ['07/12', 'ACOUGUE BOI BOM', 'BRASILIA', '150,00D'],
  ]
  linhas.forEach(([a, b, c, v], i) => {
    const y = 130 + i * 16
    d.texto(a, 40, y)
    d.texto(b, 90, y)
    if (c) d.texto(c, 300, y)
    d.texto(v, 520, y, { direita: true })
  })
  return d.pdf.save()
}
