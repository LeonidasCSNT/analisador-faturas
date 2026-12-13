import { useRef, useState } from 'react'

interface Props {
  andamento: string | null
  erro: string | null
  aoEscolher: (arquivos: File[]) => void
  aoVerExemplo: () => void
}

export function Inicio({ andamento, erro, aoEscolher, aoVerExemplo }: Props) {
  const entrada = useRef<HTMLInputElement>(null)
  const [arrastando, setArrastando] = useState(false)
  const ocupado = andamento !== null
  return (
    <main className="inicio">
      <section
        className={`faixa ${arrastando ? 'arrastando' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setArrastando(true) }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          if (!ocupado) aoEscolher([...e.dataTransfer.files])
        }}
      >
        <div className="miolo">
          <div className="chamada">
          <h1>Entenda a fatura do seu cartão</h1>
          <p className="abertura">
            Escolha a fatura e veja para onde foi o dinheiro, quantas parcelas faltam e em que mês o seu limite volta.
          </p>
          <input
            ref={entrada} type="file" hidden multiple accept="application/pdf,.pdf,image/*"
            onChange={(e) => { aoEscolher([...(e.target.files ?? [])]); e.target.value = '' }}
          />
          <div className="acoes">
            <button className="principal grande" disabled={ocupado} onClick={() => entrada.current!.click()}>
              Escolher PDF ou foto
            </button>
            <button className="grande" disabled={ocupado} onClick={aoVerExemplo}>Ver um exemplo</button>
          </div>
          <p className="situacao" role="status">{andamento}</p>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <p>A fatura é lida aqui no seu aparelho. Ela não é enviada para nenhum lugar.</p>
          </div>
          <div className="cartao ilustracao" aria-hidden="true">
            <div>
              <span className="preso" style={{ width: '56%' }}><b>preso em parcelas</b></span>
              <span className="livre"><b>livre para usar</b></span>
            </div>
          </div>
        </div>
      </section>
      <section className="miolo dicas">
        <div>
          <h2>PDF dá o melhor resultado</h2>
          <p>Baixe a fatura no aplicativo do banco ou no e‑mail. Se o arquivo tiver senha, nós pedimos na hora.</p>
        </div>
        <div>
          <h2>Se for foto</h2>
          <p>
            Deixe a folha reta, com boa luz e sem sombra. Se a fatura tiver várias páginas, escolha todas as fotos de uma
            vez. A leitura de foto erra mais, então confira os valores.
          </p>
        </div>
        <div>
          <h2>Uma fatura por vez</h2>
          <p>Tem mais de um cartão? Veja um de cada vez, porque cada cartão tem o seu próprio limite.</p>
        </div>
      </section>
    </main>
  )
}
