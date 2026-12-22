import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { budgetsAPI, categoriesAPI, transactionsAPI, Budget, Category, DashboardStats } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useLoad } from '../lib/useLoad'
import { fmt } from '../lib/format'
import NeedsPeriod from '../components/NeedsPeriod'
import BudgetForm from '../components/BudgetForm'
import { Bar, Loading, LoadError, Notice, Page, Swatch } from '../components/ui'

export default function Budgets() {
  return <Page title="Presupuestos"><NeedsPeriod>{(id) => <List periodId={id} />}</NeedsPeriod></Page>
}

function List({ periodId }: { periodId: string }) {
  const { version, bump } = usePeriodStore()
  const [form, setForm] = useState<{ editing: Budget | null } | null>(null)
  const { data, error, loading, reload } = useLoad(async () => {
    const [b, c, d] = await Promise.all([budgetsAPI.list(periodId), categoriesAPI.list(), transactionsAPI.dashboard(periodId)])
    // Lo gastado se suma desde los movimientos: el valor guardado en el presupuesto no se actualiza al editarlos.
    const stats: DashboardStats = d.data.data
    return {
      periodId, budgets: b.data.data as Budget[], categories: c.data.data as Category[],
      spent: Object.fromEntries(stats.byCategory.map((x) => [x.categoryId, x.total])) as Record<string, number>,
    }
  }, [periodId, version])

  if (error) return <LoadError text={error} retry={reload} />
  if (!data || (loading && data.periodId !== periodId)) return <Loading />

  const { budgets, spent } = data
  const free = data.categories.filter((c) => c.type === 'expense' && !budgets.some((b) => b.categoryId === c.id))

  return (
    <>
      {budgets.length === 0 ? (
        <Notice title="Este período no tiene presupuestos" text="Crea uno aquí, o define tus presupuestos base para que se carguen solos en cada período."
          action={<div className="flex flex-wrap justify-center gap-3">
            <button className="btn-primary" onClick={() => setForm({ editing: null })}>Crear presupuesto</button>
            <Link to="/budget-templates" className="btn-secondary">Definir presupuestos base</Link>
          </div>} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-ink-soft">Límite total de gasto: <strong className="num text-ink">{fmt(budgets.reduce((s, b) => s + Number(b.amount), 0))}</strong></p>
            <button className="btn-secondary" onClick={() => setForm({ editing: null })}><Plus size={18} /> Nuevo</button>
          </div>
          <ul className="panel divide-y divide-line overflow-hidden">
            {budgets.map((b) => {
              const used = spent[b.categoryId] ?? 0
              const limit = Number(b.amount)
              const over = used > limit
              return (
                <li key={b.id}>
                  <button className="w-full text-left px-4 py-3.5 hover:bg-ground" onClick={() => setForm({ editing: b })}>
                    <span className="flex items-center gap-2 mb-2">
                      <Swatch color={b.category?.color} />
                      <span className="font-medium flex-1">{b.category?.name}</span>
                      <span className="num"><strong>{fmt(used)}</strong> <span className="text-ink-soft">/ {fmt(limit)}</span></span>
                    </span>
                    <Bar pct={limit > 0 ? (used / limit) * 100 : 0} over={over} />
                    <span className={`block text-sm mt-1.5 num ${over ? 'text-over font-medium' : 'text-ink-soft'}`}>
                      {over ? `Excedido por ${fmt(used - limit)}` : limit > 0 ? `${Math.round((used / limit) * 100)}% de tu límite` : ''}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="text-sm text-ink-soft mt-3">Toca un presupuesto para cambiarlo. Solo afecta a este período.</p>
        </>
      )}
      {form && (
        <BudgetForm what="presupuesto" editing={form.editing} categories={free} onClose={() => setForm(null)}
          onSave={async (categoryId, amount) => {
            if (form.editing) await budgetsAPI.update(form.editing.id, { amount })
            else await budgetsAPI.create({ categoryId, amount, periodId })
            bump()
          }}
          onDelete={async () => { await budgetsAPI.delete(form.editing!.id); bump() }} />
      )}
    </>
  )
}
