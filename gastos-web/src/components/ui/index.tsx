import { ReactNode, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { onlyDigits, withThousands } from '../../lib/format'
import { useUiStore } from '../../store/uiStore'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="sheet" aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="px-4 pt-3 md:px-6 md:pt-5" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="btn-icon -mr-2" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="px-4 py-5 md:px-8 md:py-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold">{title}</h1>
        {action}
      </div>
      {children}
    </div>
  )
}

export function Loading() {
  return (
    <div className="flex justify-center py-16" role="status" aria-label="Cargando">
      <div className="animate-spin w-8 h-8 border-4 border-petrol border-t-transparent rounded-full" />
    </div>
  )
}

export function Notice({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="panel px-5 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="text-ink-soft mt-1 max-w-md mx-auto">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadError({ text, retry }: { text: string; retry: () => void }) {
  return <Notice title="No se pudo cargar" text={text} action={<button className="btn-secondary" onClick={retry}>Reintentar</button>} />
}

export function MoneyInput({ id, value, onChange, big, autoFocus, optional }: {
  id: string; value: string; onChange: (digits: string) => void; big?: boolean; autoFocus?: boolean; optional?: boolean
}) {
  return (
    <div className="relative">
      <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft ${big ? 'text-2xl' : ''}`}>$</span>
      <input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="0" required={!optional} autoFocus={autoFocus}
        className={`input num pl-8 ${big ? 'text-3xl font-bold h-16 pl-10' : ''}`}
        value={withThousands(value)} onChange={(e) => onChange(onlyDigits(e.target.value))} />
    </div>
  )
}

const KIND_LABELS = { expense: 'Gasto', flight: 'Pasaje', income: 'Ingreso' }

export function TypeToggle<K extends keyof typeof KIND_LABELS>({ value, options, onChange }: { value: K; options: readonly K[]; onChange: (t: K) => void }) {
  return (
    <div className="grid grid-flow-col auto-cols-fr p-1 bg-ground rounded-lg" role="group" aria-label="Tipo">
      {options.map((t) => (
        <button key={t} type="button" aria-pressed={value === t} onClick={() => onChange(t)}
          className={`min-h-[40px] rounded-md font-semibold text-sm transition-colors ${value === t ? 'bg-white shadow-sm' : 'text-ink-soft'}`}>
          {KIND_LABELS[t]}
        </button>
      ))}
    </div>
  )
}

export function Bar({ pct, over }: { pct: number; over?: boolean }) {
  return (
    <div className="h-2 bg-petrol-wash rounded overflow-hidden" aria-hidden="true">
      <div className={`h-full rounded-r ${over ? 'bg-over' : 'bg-petrol'}`} style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }} />
    </div>
  )
}

export function Swatch({ color }: { color?: string }) {
  return <span className="inline-block w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color || '#7a8c95' }} />
}

export function Toast() {
  const toast = useUiStore((s) => s.toast)
  return (
    <div className="fixed inset-x-4 z-50 flex justify-center pointer-events-none bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-6" role="status" aria-live="polite">
      {toast && (
        <p className={`px-4 py-3 rounded-lg font-medium text-white ${toast.error ? 'bg-over' : 'bg-petrol-deep'}`}>{toast.text}</p>
      )}
    </div>
  )
}
