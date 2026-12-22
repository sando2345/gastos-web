import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { budgetsAPI, budgetTemplatesAPI, periodsAPI, Budget, Period } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { addDays, addMonth, dayOf, errorText, fmt, fmtFull, periodForDate, toDigits, today } from '../lib/format'
import { Loading, LoadError, MoneyInput, Notice, Page, Sheet } from '../components/ui'

export default function Periods() {
  const { periods, status, error, selectedPeriodId, setSelectedPeriodId, loadPeriods, bump } = usePeriodStore()
  const notify = useUiStore((s) => s.notify)
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState<{ editing: Period | null } | null>(null)
  const currentId = periodForDate(periods, today())?.id

  useEffect(() => {
    if (params.get('nuevo') && status === 'ready') { setForm({ editing: null }); setParams({}, { replace: true }) }
  }, [params, status])

  const remove = async (p: Period) => {
    if (!confirm(`¿Eliminar ${p.name}? También se borran sus presupuestos. Sus movimientos quedan guardados, pero sin período.`)) return
    try {
      await periodsAPI.delete(p.id)
      notify('Período eliminado')
      await loadPeriods()
      bump()
    } catch (err) {
      notify(errorText(err, 'No se pudo eliminar el período.'), true)
    }
  }

  return (
    <Page title="Períodos" action={status === 'ready' && <button className="btn-primary" onClick={() => setForm({ editing: null })}><Plus size={18} /> Nuevo</button>}>
      <p className="text-ink-soft mb-5 max-w-prose">Cada período va desde el día siguiente a un cierre de tu tarjeta hasta el próximo cierre.</p>
      {status === 'error' ? <LoadError text={error} retry={loadPeriods} /> : status !== 'ready' ? <Loading /> : periods.length === 0 ? (
        <Notice title="Todavía no tienes períodos" text="Crea el primero con las fechas de cierre de tu tarjeta." />
      ) : (
        <ul className="panel divide-y divide-line overflow-hidden">
          {periods.map((p) => (
            <li key={p.id} className="flex items-center pr-1">
              <button className="flex-1 min-w-0 text-left px-4 py-3" onClick={() => setSelectedPeriodId(p.id)} aria-pressed={selectedPeriodId === p.id}>
                <span className="font-medium">{p.name}</span>
                {p.id === currentId && <span className="ml-2 text-sm font-medium text-petrol">En curso</span>}
                {p.id === selectedPeriodId && p.id !== currentId && <span className="ml-2 text-sm font-medium text-petrol">Viendo</span>}
                <span className="block text-sm text-ink-soft num">{fmtFull(p.startDate)} al {fmtFull(p.endDate)}</span>
              </button>
              <button className="btn-icon" aria-label={`Editar ${p.name}`} onClick={() => setForm({ editing: p })}><Pencil size={18} /></button>
              <button className="btn-icon" aria-label={`Eliminar ${p.name}`} onClick={() => remove(p)}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      )}
      {form && <PeriodForm editing={form.editing} periods={periods} onClose={() => setForm(null)} onSaved={async (p, limitsOk) => {
        await loadPeriods()
        if (!form.editing && periodForDate([p], today())) setSelectedPeriodId(p.id)
        bump()
        setForm(null)
        if (limitsOk) notify('Período guardado')
        else notify('El período se creó, pero no se guardaron todos los límites. Revísalos en Presupuestos.', true)
      }} />}
    </Page>
  )
}

function PeriodForm({ editing, periods, onClose, onSaved }: {
  editing: Period | null; periods: Period[]; onClose: () => void; onSaved: (p: Period, limitsOk: boolean) => Promise<void>
}) {
  // Un período nuevo parte propuesto a continuación del último, con el mismo día de cierre.
  const lastEnd = periods.map((p) => dayOf(p.endDate)).sort().pop()
  const [name, setName] = useState(editing?.name ?? '')
  const [start, setStart] = useState(editing ? dayOf(editing.startDate) : lastEnd ? addDays(lastEnd, 1) : '')
  const [end, setEnd] = useState(editing ? dayOf(editing.endDate) : lastEnd ? addMonth(lastEnd) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Límites que se copiarán al período nuevo, para revisarlos antes de guardar.
  const [templates, setTemplates] = useState<Budget[]>([])
  const [limits, setLimits] = useState<Record<string, string>>({})
  useEffect(() => {
    if (editing) return
    budgetTemplatesAPI.list().then((r) => {
      const list: Budget[] = r.data.data
      setTemplates(list)
      setLimits(Object.fromEntries(list.map((t) => [t.categoryId, toDigits(t.amount)])))
    }).catch(() => {}) // si falla, el período se crea igual con los presupuestos base
  }, [])
  const total = Object.values(limits).reduce((s, v) => s + Number(v), 0)

  // La API copia los presupuestos base al pedirlos por primera vez; después se aplican los cambios.
  const applyLimits = async (periodId: string) => {
    const budgets: Budget[] = (await budgetsAPI.list(periodId)).data.data
    for (const b of budgets) {
      const wanted = limits[b.categoryId]
      if (wanted === undefined || Number(wanted) === Number(b.amount)) continue
      if (Number(wanted) > 0) await budgetsAPI.update(b.id, { amount: Number(wanted) })
      else await budgetsAPI.delete(b.id)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (end <= start) { setError('El cierre debe ser posterior al inicio.'); return }
    const clash = periods.find((p) => p.id !== editing?.id && start <= dayOf(p.endDate) && dayOf(p.startDate) <= end)
    if (clash) { setError(`Las fechas se cruzan con ${clash.name} (${fmtFull(clash.startDate)} al ${fmtFull(clash.endDate)}).`); return }
    setBusy(true)
    setError('')
    try {
      const payload = { name: name.trim() || undefined, startDate: start, endDate: end }
      const res = editing ? await periodsAPI.update(editing.id, payload) : await periodsAPI.create(payload)
      const limitsOk = editing || !templates.length ? true : await applyLimits(res.data.data.id).then(() => true, () => false)
      await onSaved(res.data.data, limitsOk)
    } catch (err) {
      setError(errorText(err, 'No se pudo guardar el período.'))
      setBusy(false)
    }
  }

  return (
    <Sheet title={editing ? 'Editar período' : 'Nuevo período'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className="label" htmlFor="p-start">Inicio</label>
            <input id="p-start" type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} required />
          </div>
          <div className="min-w-0">
            <label className="label" htmlFor="p-end">Cierre</label>
            <input id="p-end" type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} required />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="p-name">Nombre (opcional)</label>
          <input id="p-name" type="text" className="input" placeholder="Si lo dejas vacío, se usa el mes de cierre" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        {templates.length > 0 && (
          <details className="border border-line rounded-lg">
            <summary className="cursor-pointer px-3 py-3">
              Límite de gasto: <strong className="num">{fmt(total)}</strong>
              <span className="block text-sm text-petrol font-medium">Revisar o cambiar por categoría</span>
            </summary>
            <div className="px-3 pb-3 space-y-2">
              <p className="text-sm text-ink-soft">Son tus presupuestos base. Lo que cambies aquí vale solo para este período; deja en blanco lo que no quieras usar.</p>
              {templates.map((t) => (
                <div key={t.id} className="grid grid-cols-[1fr_9rem] items-center gap-3">
                  <label htmlFor={`l-${t.id}`}>{t.category?.name}</label>
                  <MoneyInput id={`l-${t.id}`} optional value={limits[t.categoryId] ?? ''} onChange={(v) => setLimits((l) => ({ ...l, [t.categoryId]: v }))} />
                </div>
              ))}
            </div>
          </details>
        )}
        {error && <p role="alert" className="bg-over-wash text-over rounded-lg px-3 py-2">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Guardando…' : 'Guardar período'}</button>
      </form>
    </Sheet>
  )
}
