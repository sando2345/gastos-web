import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Budget, Category } from '../lib/api'
import { errorText, toDigits } from '../lib/format'
import { MoneyInput, Sheet } from './ui'

// Formulario común de Presupuestos y Presupuestos base.
export default function BudgetForm({ what, editing, categories, onSave, onDelete, onClose }: {
  what: string
  editing: Budget | null
  categories: Category[]
  onSave: (categoryId: string, amount: number) => Promise<unknown>
  onDelete: () => Promise<unknown>
  onClose: () => void
}) {
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? '')
  const [amount, setAmount] = useState(editing ? toDigits(editing.amount) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true)
    setError('')
    try { await action(); onClose() } catch (err) { setError(errorText(err, fallback)); setBusy(false) }
  }

  return (
    <Sheet title={editing ? editing.category?.name ?? 'Editar' : `Nuevo ${what}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => onSave(categoryId, Number(amount)), 'No se pudo guardar. Intenta de nuevo.') }}>
        {!editing && (
          <div>
            <label className="label" htmlFor="b-cat">Categoría</label>
            <select id="b-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">Elige una categoría</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="label" htmlFor="b-amount">Límite por período</label>
          <MoneyInput id="b-amount" big value={amount} onChange={setAmount} />
        </div>
        {error && <p role="alert" className="bg-over-wash text-over rounded-lg px-3 py-2">{error}</p>}
        <div className="flex gap-3">
          {editing && (
            <button type="button" className="btn-danger" disabled={busy}
              onClick={() => confirm(`¿Eliminar este ${what}? Tus movimientos no se borran.`) && run(onDelete, 'No se pudo eliminar. Intenta de nuevo.')}>
              <Trash2 size={18} /> Eliminar
            </button>
          )}
          <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Sheet>
  )
}
