import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { transactionsAPI, categoriesAPI, budgetsAPI, Category, Budget, Transaction, EXTRA_CATEGORY_ID } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { dayOf, errorText, periodForDate, toDigits, today } from '../lib/format'
import { MoneyInput, Sheet, Swatch, TypeToggle } from './ui'

export const PAYMENT_METHODS = [
  { value: 'credit_card', label: 'Tarjeta de crédito' },
  { value: 'debit_card', label: 'Tarjeta de débito' },
  { value: 'bank_transfer', label: 'Transferencia' },
  { value: 'cash', label: 'Efectivo' },
  { value: 'digital_wallet', label: 'Billetera digital' },
]

const LAST_METHOD = 'lastPaymentMethod'

export default function TransactionForm({ editing }: { editing: Transaction | null }) {
  const { periods, selectedPeriodId, bump } = usePeriodStore()
  const { closeForm, notify, newType } = useUiStore()
  const [categories, setCategories] = useState<Category[]>([])
  const [budgeted, setBudgeted] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const firstDate = editing ? dayOf(editing.date) : today()
  const [form, setForm] = useState({
    type: editing?.type ?? newType,
    categoryId: editing?.categoryId ?? '',
    amount: editing ? toDigits(editing.amount) : '',
    description: editing?.description ?? '',
    date: firstDate,
    periodId: editing?.periodId ?? periodForDate(periods, firstDate)?.id ?? selectedPeriodId ?? '',
    paymentMethod: editing?.paymentMethod ?? localStorage.getItem(LAST_METHOD) ?? 'credit_card',
    notes: editing?.notes ?? '',
    isFixed: editing?.isFixed ?? false,
  })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  useEffect(() => {
    categoriesAPI.list().then((r) => setCategories(r.data.data))
      .catch((e) => setError(errorText(e, 'No se pudieron cargar las categorías.')))
  }, [])

  useEffect(() => {
    if (!form.periodId) return
    let current = true
    setBudgeted(null)
    budgetsAPI.list(form.periodId)
      .then((r) => { if (current) setBudgeted((r.data.data as Budget[]).map((b) => b.categoryId)) })
      .catch((e) => { if (current) { setBudgeted([]); setError(errorText(e, 'No se pudieron cargar los presupuestos.')) } })
    return () => { current = false }
  }, [form.periodId])

  const available = categories.filter((c) =>
    c.type === form.type && (
      form.type === 'income' || c.id === EXTRA_CATEGORY_ID ||
      budgeted?.includes(c.id) || c.id === editing?.categoryId
    ))

  // Si al cambiar de período la categoría elegida ya no tiene presupuesto, hay que elegir otra.
  useEffect(() => {
    if (budgeted && categories.length && form.categoryId && !available.some((c) => c.id === form.categoryId)) set({ categoryId: '' })
  }, [budgeted, categories, form.type])

  const dateMatch = periodForDate(periods, form.date)
  const changeDate = (date: string) => set({ date, periodId: periodForDate(periods, date)?.id ?? form.periodId })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.categoryId) { setError('Elige una categoría.'); return }
    setBusy(true)
    setError('')
    const category = categories.find((c) => c.id === form.categoryId)
    const payload = { ...form, amount: Number(form.amount), description: form.description.trim() || category?.name }
    try {
      if (editing) await transactionsAPI.update(editing.id, payload)
      else await transactionsAPI.create(payload)
      localStorage.setItem(LAST_METHOD, form.paymentMethod)
      const saved = form.type === 'expense' ? 'Gasto guardado' : 'Ingreso guardado'
      const period = periods.find((p) => p.id === form.periodId)
      notify(period && period.id !== selectedPeriodId ? `${saved} en ${period.name}` : saved)
      bump()
      closeForm()
    } catch (err) {
      setError(errorText(err, 'No se pudo guardar. Intenta de nuevo.'))
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!editing || !confirm(`¿Eliminar "${editing.description}"?`)) return
    setBusy(true)
    try {
      await transactionsAPI.delete(editing.id)
      notify('Movimiento eliminado')
      bump()
      closeForm()
    } catch (err) {
      setError(errorText(err, 'No se pudo eliminar. Intenta de nuevo.'))
      setBusy(false)
    }
  }

  return (
    <Sheet title={editing ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={closeForm}>
      <form onSubmit={submit} className="space-y-4">
        <TypeToggle value={form.type} onChange={(type) => type !== form.type && set({ type, categoryId: '' })} />

        <div>
          <label className="label" htmlFor="tx-amount">Monto</label>
          <MoneyInput id="tx-amount" big autoFocus={!editing} value={form.amount} onChange={(amount) => set({ amount })} />
        </div>

        <fieldset>
          <legend className="label">Categoría</legend>
          {form.type === 'expense' && budgeted === null && form.periodId ? (
            <p className="text-ink-soft py-2">Cargando categorías…</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {available.map((c) => (
                <button key={c.id} type="button" aria-pressed={form.categoryId === c.id} onClick={() => set({ categoryId: c.id })}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-3 rounded-lg border text-left font-medium ${
                    form.categoryId === c.id ? 'bg-petrol-deep border-petrol-deep text-white' : 'bg-white border-line'
                  }`}>
                  <Swatch color={c.color} /> {c.name}
                </button>
              ))}
            </div>
          )}
          {form.type === 'income' && categories.length > 0 && available.length === 0 && (
            <p className="text-sm text-ink-soft">No tienes categorías de ingreso. Crea una, por ejemplo Sueldo, en Categorías.</p>
          )}
          {form.type === 'expense' && budgeted?.length === 0 && (
            <p className="text-sm text-ink-soft mt-2">Este período no tiene presupuestos. Crea uno para ver sus categorías aquí.</p>
          )}
        </fieldset>

        <div>
          <label className="label" htmlFor="tx-desc">Descripción (opcional)</label>
          <input id="tx-desc" type="text" className="input" placeholder="Si la dejas vacía, se usa la categoría"
            value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className="label" htmlFor="tx-date">Fecha</label>
            <input id="tx-date" type="date" className="input" value={form.date} onChange={(e) => changeDate(e.target.value)} required />
          </div>
          <div className="min-w-0">
            <label className="label" htmlFor="tx-method">Medio de pago</label>
            <select id="tx-method" className="input" value={form.paymentMethod} onChange={(e) => set({ paymentMethod: e.target.value })}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="tx-period">Se cuenta en el período</label>
          <select id="tx-period" className="input" value={form.periodId} onChange={(e) => set({ periodId: e.target.value })} required>
            {!form.periodId && <option value="">Elige un período</option>}
            {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {!dateMatch && <p className="text-sm text-over mt-1">Ningún período incluye esta fecha. Revisa que sea el correcto o crea uno nuevo.</p>}
        </div>

        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input type="checkbox" className="w-5 h-5 accent-petrol" checked={form.isFixed} onChange={(e) => set({ isFixed: e.target.checked })} />
          <span>Se repite todos los períodos (fijo)</span>
        </label>

        <details open={!!form.notes || undefined}>
          <summary className="cursor-pointer text-petrol font-medium py-2">Agregar notas</summary>
          <textarea aria-label="Notas" className="input py-2" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
        </details>

        {error && <p role="alert" className="bg-over-wash text-over rounded-lg px-3 py-2">{error}</p>}

        <div className="sticky bottom-0 bg-white flex gap-3 py-3 -mb-3">
          {editing && <button type="button" className="btn-danger" onClick={remove} disabled={busy}><Trash2 size={18} /> Eliminar</button>}
          <button type="submit" className="btn-primary flex-1" disabled={busy}>
            {busy ? 'Guardando…' : form.type === 'expense' ? 'Guardar gasto' : 'Guardar ingreso'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
