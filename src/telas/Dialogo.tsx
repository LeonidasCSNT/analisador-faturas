import { useEffect, useRef, type ReactNode } from 'react'

export function Dialogo({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="titulo-dialogo" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <h2 id="titulo-dialogo">{titulo}</h2>
      {children}
    </dialog>
  )
}
