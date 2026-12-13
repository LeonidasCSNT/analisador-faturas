import { useState } from 'react'
import { Dialogo } from './Dialogo'

export function PedidoDeSenha({ nome, errada, responder }: { nome: string; errada: boolean; responder: (s: string | null) => void }) {
  const [senha, setSenha] = useState('')
  return (
    <Dialogo titulo="Esta fatura tem senha" aoFechar={() => responder(null)}>
      <form onSubmit={(e) => { e.preventDefault(); if (senha) responder(senha) }}>
        <p>
          O banco protegeu o arquivo “{nome}”. A senha costuma ser formada por números do seu CPF. O e-mail em que a fatura
          chegou explica quais usar.
        </p>
        <label className="campo">
          Senha do PDF
          <input type="password" autoComplete="off" autoFocus value={senha} onChange={(e) => setSenha(e.target.value)}
            aria-invalid={errada} aria-describedby={errada ? 'senha-errada' : undefined} />
        </label>
        {errada && <p id="senha-errada" className="erro">Essa senha não abriu o arquivo. Confira e digite de novo.</p>}
        <p className="miudo">A senha só é usada para abrir o arquivo aqui no aparelho. Ela não é guardada.</p>
        <div className="acoes">
          <button className="principal" type="submit">Abrir fatura</button>
          <button type="button" onClick={() => responder(null)}>Cancelar</button>
        </div>
      </form>
    </Dialogo>
  )
}
