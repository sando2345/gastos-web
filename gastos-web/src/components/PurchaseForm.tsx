import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { transactionsAPI, categoriesAPI, Category, Transaction } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { errorText } from '../lib/format'
import { Sheet } from './ui'

// Edita una compra en cuotas completa, no una cuota suelta.
export default function PurchaseForm({ purchase }: { purchase: Transaction }) {
  const bump = usePeriodStore((s) => s.bump)
  const { closeForm, notify } = useUiStore()
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState(purchase.categoryId)
  const [description, setDescription] = useState(purchase.description)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    categoriesAPI.list().then((r) => setCategories((r.data.data as Category[]).filter((c) => c.type === 'expense')))
      .catch((e) => setError(errorText(e, 'No se pudieron cargar las categorías.')))
  }, [])

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true)
    setError('')
    try { await action(); notify(done); bump(); closeForm() } catch (err) { setError(errorText(err, 'No se pudo completar. Intenta de nuevo.')); setBusy(false) }
  }

  return (
    <Sheet title={`Compra en ${purchase.installmentTotal} cuotas`} onClose={closeForm}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault()
        run(() => transactionsAPI.updatePurchase(purchase.installmentGroup!, { categoryId, description }), 'Compra actualizada')
      }}>
        <div>
          <label className="label" htmlFor="pu-desc">Descripción</label>
          <input id="pu-desc" className="input" value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={300} />
        </div>
        <div>
          <label className="label" htmlFor="pu-cat">Categoría</label>
          <select id="pu-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.length === 0 && <option value={categoryId}>{purchase.category?.name}</option>}
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <p className="text-sm text-ink-soft">Los cambios valen para todas las cuotas. Para corregir el monto, la fecha o el número de cuotas, elimina la compra y regístrala de nuevo.</p>
        {error && <p role="alert" className="bg-over-wash text-over rounded-lg px-3 py-2">{error}</p>}
        <div className="flex gap-3">
          <button type="button" className="btn-danger" disabled={busy}
            onClick={() => confirm(`¿Eliminar "${purchase.description}"? Se borran sus ${purchase.installmentTotal} cuotas, también las de períodos anteriores.`)
              && run(() => transactionsAPI.delete(purchase.id), 'Compra eliminada')}>
            <Trash2 size={18} /> Eliminar
          </button>
          <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Sheet>
  )
}
