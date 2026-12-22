import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Copy, Pin, Plane } from 'lucide-react'
import { transactionsAPI, Transaction } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { useLoad } from '../lib/useLoad'
import { dayOf, errorText, fmt, fmtDayHeading } from '../lib/format'
import NeedsPeriod from '../components/NeedsPeriod'
import { PAYMENT_METHODS } from '../components/TransactionForm'
import { Loading, LoadError, Notice, Page, Swatch } from '../components/ui'

const FILTERS = [['all', 'Todos'], ['expense', 'Gastos'], ['income', 'Ingresos']] as const

export default function Transactions() {
  return <Page title="Movimientos"><NeedsPeriod>{(id) => <List periodId={id} />}</NeedsPeriod></Page>
}

function List({ periodId }: { periodId: string }) {
  const { periods, version, bump } = usePeriodStore()
  const { openForm, notify } = useUiStore()
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all')
  // La categoría y el medio de pago van en la dirección, para abrir la lista ya filtrada desde el Resumen.
  const [params, setParams] = useSearchParams()
  const [copying, setCopying] = useState(false)
  const { data, error, loading, reload } = useLoad(async () => {
    const res = await transactionsAPI.list({ periodId, limit: 1000 })
    return { periodId, items: res.data.data as Transaction[] }
  }, [periodId, version])

  if (error) return <LoadError text={error} retry={reload} />
  if (!data || (loading && data.periodId !== periodId)) return <Loading />

  const byType = data.items.filter((t) => filter === 'all' || t.type === filter)
  const categories = [...new Map(byType.map((t) => [t.categoryId, t.category?.name ?? 'Sin nombre']))].sort((a, b) => a[1].localeCompare(b[1], 'es'))
  const wanted = params.get('categoria')
  const categoryId = categories.some(([id]) => id === wanted) ? wanted! : ''
  const methods = PAYMENT_METHODS.filter((m) => byType.some((t) => t.paymentMethod === m.value))
  const method = methods.find((m) => m.value === params.get('medio'))?.value ?? ''
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const items = byType.filter((t) => (!categoryId || t.categoryId === categoryId) && (!method || t.paymentMethod === method))
  const total = items.reduce((s, t) => s + (t.type === 'income' ? 1 : -1) * Number(t.amount), 0)
  const days = new Map<string, Transaction[]>()
  items.forEach((t) => { const d = dayOf(t.date); days.set(d, [...(days.get(d) ?? []), t]) })

  const previous = periods[periods.findIndex((p) => p.id === periodId) + 1]
  const copyFixed = async () => {
    const already = data.items.filter((t) => t.isFixed).length
    const warning = already ? `\n\nEste período ya tiene ${already} ${already === 1 ? 'fijo' : 'fijos'}: podrían quedar repetidos.` : ''
    if (!confirm(`¿Copiar los gastos fijos de ${previous.name}?${warning}`)) return
    setCopying(true)
    try {
      const res = await transactionsAPI.copyFixed(previous.id, periodId)
      notify(res.data.message)
      bump()
    } catch (err) {
      notify(errorText(err, 'No se pudieron copiar los gastos fijos.'), true)
    } finally {
      setCopying(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {FILTERS.map(([value, label]) => (
          <button key={value} onClick={() => setFilter(value)} aria-pressed={filter === value}
            className={`min-h-[44px] px-4 rounded-lg font-medium border ${filter === value ? 'bg-petrol-deep border-petrol-deep text-white' : 'bg-white border-line'}`}>
            {label}
          </button>
        ))}
        {previous && (
          <button className="btn-secondary w-full sm:w-auto sm:ml-auto" onClick={copyFixed} disabled={copying}>
            <Copy size={16} /> Copiar fijos de {previous.name}
          </button>
        )}
      </div>

      {categories.length > 0 && (
        <div className="mb-5 sm:max-w-xl">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="label" htmlFor="m-cat">Categoría</label>
              <select id="m-cat" className="input" value={categoryId} onChange={(e) => setParam('categoria', e.target.value)}>
                <option value="">Todas</option>
                {categories.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
            <div className="min-w-0">
              <label className="label" htmlFor="m-method">Medio de pago</label>
              <select id="m-method" className="input" value={method} onChange={(e) => setParam('medio', e.target.value)}>
                <option value="">Todos</option>
                {methods.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          </div>
          {(categoryId || method) && (
            <p className="mt-2 text-ink-soft">
              {items.length} {items.length === 1 ? 'movimiento' : 'movimientos'}, total <strong className="num text-ink">{fmt(Math.abs(total))}</strong>
            </p>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <Notice title="No hay movimientos aquí" text="Registra el primero con el botón de agregar."
          action={<button className="btn-primary" onClick={() => openForm()}>Agregar movimiento</button>} />
      ) : [...days].map(([day, txs]) => (
        <section key={day} className="mb-5">
          <h2 className="font-semibold mb-2">{fmtDayHeading(day)}</h2>
          <ul className="panel divide-y divide-line overflow-hidden">
            {txs.map((t) => (
              <li key={t.id}>
                <button onClick={() => openForm(t)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-ground">
                  <Swatch color={t.category?.color} />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="font-medium truncate">{t.description}</span>
                      {t.flightDate && <Plane size={14} className="text-ink-soft flex-shrink-0" aria-label="Pasaje" />}
                      {t.isFixed && <Pin size={14} className="text-ink-soft flex-shrink-0" aria-label="Fijo" />}
                    </span>
                    <span className="block text-sm text-ink-soft truncate">
                      {t.installmentGroup && `Cuota ${t.installmentNumber} de ${t.installmentTotal}, `}{t.installmentGroup ? t.category?.name.toLowerCase() : t.category?.name}, {PAYMENT_METHODS.find((m) => m.value === t.paymentMethod)?.label.toLowerCase()}
                    </span>
                  </span>
                  <span className="num font-semibold">{t.type === 'income' ? '+' : ''}{fmt(t.amount)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
