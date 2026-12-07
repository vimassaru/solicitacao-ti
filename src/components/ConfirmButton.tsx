import { useEffect, useRef, useState } from 'react'
import { btnSmCls } from '../ui'

/** Remoção com dois cliques (não há confirm() nativo confiável). */
export function ConfirmButton({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])
  return (
    <button
      type="button"
      className={`rounded-lg border border-danger px-2.5 py-1 text-[13px] font-semibold cursor-pointer ${btnSmCls} ${
        armed ? 'bg-danger text-bg' : 'bg-transparent text-danger'
      }`}
      onClick={() => {
        if (armed) { window.clearTimeout(t.current); setArmed(false); onConfirm(); return }
        setArmed(true)
        t.current = window.setTimeout(() => setArmed(false), 3000)
      }}
    >
      {armed ? 'Confirmar?' : label}
    </button>
  )
}
