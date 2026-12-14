# Fatura explicada

Lê a fatura do cartão de crédito e explica em português simples:

- para onde foi o dinheiro, por categoria;
- quanto do limite está preso em compras parceladas;
- quantas parcelas faltam em cada compra;
- quanto do limite volta a cada mês.

Aceita **PDF** (inclusive com senha) e **foto** (JPG ou PNG). Foi pensado para Nubank, Itaú, Bradesco, Santander, Banco do Brasil e Caixa.

## Como abrir

Abra no navegador do computador ou do celular, sem instalar nada: **https://leonidascsnt.github.io/analisador-faturas/**

### Rodar no seu computador

É preciso ter o [Node.js](https://nodejs.org) 22.12 ou mais novo.

No Windows, dê dois cliques em `Abrir aplicativo.cmd`. Em outros sistemas:

```
npm install
npm start
```

Para usar no celular, com ele e o computador no mesmo Wi-Fi, rode `npm run celular` e abra no celular o endereço que aparece em "Network". O Windows pode pedir permissão de rede.

## Privacidade

- A fatura é lida dentro do navegador. Não há login nem envio de dados: o site só entrega o aplicativo.
- O aplicativo pronto bloqueia qualquer conexão com outros endereços (regra `Content-Security-Policy` em `vite.config.ts`).
- Nada fica guardado, a não ser que a pessoa marque "Lembrar desta fatura". Nesse caso, os dados ficam sem criptografia no navegador daquele aparelho.
- O `.gitignore` recusa PDFs, fotos e planilhas, para uma fatura real não ir parar no Git.

## A regra do limite

1. A compra parcelada ocupa o limite pelo valor total no dia da compra.
2. Cada fatura paga devolve ao limite o valor de uma parcela.
3. Preso = valor da parcela × parcelas não pagas. A parcela desta fatura conta até a pessoa marcar que pagou.

Anuidade e seguro parcelados ficam fora da conta, e cada compra pode ser incluída ou excluída na tela. Os bancos podem variar: vale o que aparece no aplicativo do banco.

## O que ainda não foi testado

- **Nenhuma fatura real foi usada.** Os testes usam faturas inventadas que imitam jeitos comuns de organizar os dados (duas colunas, parcela colada no nome, dólar e real, sinal no fim). O desenho verdadeiro de cada banco pode ser diferente.
- A leitura de foto foi testada com uma imagem simulada e com PDFs convertidos em imagem, não com fotos tiradas por um celular.
- Prints da tela do aplicativo do banco podem não ser entendidos, porque nem sempre trazem data, nome e valor na mesma linha.

Por isso o aplicativo compara a soma lida com o total impresso, mostra a diferença e lista as linhas que não entendeu.

## Para quem for mexer no código

```
npm run dev          # desenvolvimento
npm test             # leitura, parcelas e categorias
npm run teste:tela   # fluxo completo no Microsoft Edge, com capturas em capturas/
npm run ficticias    # recria a fatura de exemplo
npm run publicar     # atualiza a pasta docs, usada pelo GitHub Pages
```

- `src/nucleo/`: leitura e contas, sem depender da tela
- `src/leitura.ts`: abre PDF e foto no navegador (pdf.js e Tesseract)
- `src/telas/`: interface
- `scripts/ficticias.mjs`: faturas inventadas dos testes

## Feito com

[React](https://react.dev), [pdf.js](https://mozilla.github.io/pdf.js/) (Apache 2.0), [Tesseract.js](https://tesseract.projectnaptha.com) (Apache 2.0) e a fonte [Lexend](https://www.lexend.com) (OFL 1.1).
