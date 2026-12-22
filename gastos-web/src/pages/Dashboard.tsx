import { Link } from 'react-router-dom'
import { transactionsAPI, budgetsAPI, Budget, DashboardStats, Transaction, EXTRA_CATEGORY_ID } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { useLoad } from '../lib/useLoad'
import { dayOf, daysBetween, fmt, fmtFull, fmtShort, periodForDate, today } from '../lib/format'
import { PAYMENT_METHODS } from '../components/TransactionForm'
import NeedsPeriod from '../components/NeedsPeriod'
import { Bar, Loading, LoadError, Page, Swatch } from '../components/ui'

export default function Dashboard() {
  return <Page title="Resumen"><NeedsPeriod>{(id) => <Summary periodId={id} />}</NeedsPeriod></Page>
}

function Summary({ periodId }: { periodId: string }) {
  const { periods, version } = usePeriodStore()
  const openForm = useUiStore((s) => s.openForm)
  const { data, error, loading, reload } = useLoad(async () => {
    // Primero los presupuestos: al pedirlos, la API crea los del período a partir de los presupuestos base.
    const budgets: Budget[] = (await budgetsAPI.list(periodId)).data.data
    const stats: DashboardStats = (await transactionsAPI.dashboard(periodId)).data.data
    const [f, e] = await Promise.all([transactionsAPI.flights(), transactionsAPI.list({ periodId, type: 'expense', limit: 1000 })])
    const byMethod: Record<string, number> = {}
    for (const t of e.data.data as Transaction[]) byMethod[t.paymentMethod] = (byMethod[t.paymentMethod] ?? 0) + Number(t.amount)
    return { periodId, budgets, stats, flights: f.data.data as Transaction[], byMethod }
  }, [periodId, version])

  if (error) return <LoadError text={error} retry={reload} />
  if (!data || (loading && data.periodId !== periodId)) return <Loading />

  const { budgets, stats, flights, byMethod } = data
  const methods = PAYMENT_METHODS.filter((m) => byMethod[m.value]).sort((a, b) => byMethod[b.value] - byMethod[a.value])
  const period = periods.find((p) => p.id === periodId)!
  const now = today()
  const start = dayOf(period.startDate)
  const end = dayOf(period.endDate)
  const isCurrent = start <= now && now <= end
  const totalDays = daysBetween(start, end) + 1
  const dayPct = ((daysBetween(start, now) + 0.5) / totalDays) * 100

  const budget = budgets.reduce((s, b) => s + Number(b.amount), 0)
  const spent = stats.totalExpenses
  const income = stats.totalIncome
  const balance = income - spent

  const rows = [
    ...budgets.map((b) => ({
      id: b.categoryId, name: b.category?.name ?? 'Sin nombre', color: b.category?.color, budget: Number(b.amount),
      spent: stats.byCategory.find((c) => c.categoryId === b.categoryId)?.total ?? 0,
    })),
    ...stats.byCategory.filter((c) => !budgets.some((b) => b.categoryId === c.categoryId))
      .map((c) => ({ id: c.categoryId, name: c.name, color: c.color, budget: 0, spent: c.total })),
  ].sort((a, b) => b.spent - a.spent || b.budget - a.budget)

  return (
    <div className="space-y-5">
      {!periodForDate(periods, now) && (
        <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
          <p>Ningún período incluye el día de hoy. El más reciente termina el {fmtFull(periods[0].endDate)}.</p>
          <Link to="/periods?nuevo=1" className="btn-primary">Crear período</Link>
        </div>
      )}

      <section className="panel p-5 md:p-7" aria-label="Ingresos menos gastos">
        <p className="text-ink-soft">{balance < 0 && income > 0 ? 'Gastaste más de lo que ingresó' : 'Te queda'}</p>
        <p className={`num text-4xl md:text-5xl font-bold tracking-tight ${balance < 0 ? 'text-over' : ''}`}>{fmt(balance)}</p>

        <dl className="grid grid-cols-2 gap-3 mt-4 max-w-md">
          <div><dt className="text-sm text-ink-soft">Ingresos</dt><dd className="num text-lg font-semibold">{fmt(income)}</dd></div>
          <div><dt className="text-sm text-ink-soft">Gastos</dt><dd className="num text-lg font-semibold">{fmt(spent)}</dd></div>
          <div className="col-span-2">
            <dt className="text-sm text-ink-soft">Gastado con tarjeta de crédito</dt>
            <dd className="num text-lg font-semibold">
              {byMethod.credit_card ? <Link to="/transactions?medio=credit_card" className="underline decoration-line underline-offset-4">{fmt(byMethod.credit_card)}</Link> : fmt(0)}
            </dd>
          </div>
        </dl>

        {income > 0 ? (
          <>
            <div className="relative mt-9 mb-3">
              <div className="h-5 rounded bg-petrol-wash overflow-hidden">
                <div className={`h-full rounded-r ${balance < 0 ? 'bg-over' : 'bg-petrol'}`} style={{ width: `${Math.min((spent / income) * 100, 100)}%` }} />
              </div>
              {isCurrent && (
                <div className="absolute -top-1.5 h-8 w-1 -ml-0.5 rounded bg-sun ring-2 ring-white" style={{ left: `${dayPct}%` }}>
                  <span className={`absolute bottom-full mb-0.5 text-sm font-medium text-ink ${dayPct > 85 ? 'right-0' : dayPct < 15 ? 'left-0' : 'left-1/2 -translate-x-1/2'}`}>Hoy</span>
                </div>
              )}
            </div>
            <div className="flex justify-between text-sm text-ink-soft num"><span>{fmtShort(start)}</span><span>{fmtShort(end)}</span></div>
            <p className="mt-3">Has gastado el {Math.round((spent / income) * 100)}% de tus ingresos.</p>
          </>
        ) : (
          <div className="mt-4 bg-petrol-wash rounded-lg p-4">
            <p>Todavía no registras ingresos en este período. Agrega tu sueldo para ver cuánto te queda.</p>
            <button className="btn-primary mt-3" onClick={() => openForm(undefined, 'income')}>Agregar ingreso</button>
          </div>
        )}

        {budget > 0 && (
          <p className={`mt-3 ${spent > budget ? 'text-over font-medium' : 'text-ink-soft'}`}>
            {spent > budget ? <>Superaste por <span className="num">{fmt(spent - budget)}</span> el límite de </> : 'Límite de '}
            <Link to="/budgets" className="underline">tus presupuestos</Link>{spent > budget ? '' : ': '}
            {spent <= budget && <><span className="num">{fmt(budget)}</span> ({Math.round((spent / budget) * 100)}% usado)</>}.
          </p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr] items-start">
        <section className="panel p-5">
          <h2 className="text-lg font-semibold mb-2">Por categoría</h2>
          {rows.length === 0 ? <p className="text-ink-soft py-4">Todavía no hay gastos en este período.</p> : (
            <ul className="divide-y divide-line">
              {rows.map((r) => {
                const over = r.budget > 0 && r.spent > r.budget
                return (
                  <li key={r.id} className="py-3">
                    <div className="flex items-baseline gap-2">
                      <span className="self-center"><Swatch color={r.color} /></span>
                      <span className="font-medium flex-1 min-w-0">
                        {r.spent > 0 ? <Link to={`/transactions?categoria=${r.id}`} className="underline decoration-line underline-offset-4">{r.name}</Link> : r.name}
                      </span>
                      <span className="num font-semibold">{fmt(r.spent)}</span>
                    </div>
                    {r.budget > 0 && <div className="mt-2"><Bar pct={(r.spent / r.budget) * 100} over={over} /></div>}
                    <p className={`text-sm mt-1 num ${over ? 'text-over font-medium' : 'text-ink-soft'}`}>
                      {r.budget === 0 ? (r.id === EXTRA_CATEGORY_ID ? 'Fuera del presupuesto' : 'Sin presupuesto')
                        : over ? `Excedido por ${fmt(r.spent - r.budget)} (límite ${fmt(r.budget)})`
                        : `${Math.round((r.spent / r.budget) * 100)}% de tu límite de ${fmt(r.budget)}`}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="space-y-5">
          {methods.length > 0 && (
            <section className="panel p-5">
              <h2 className="text-lg font-semibold mb-2">Por medio de pago</h2>
              <ul className="divide-y divide-line">
                {methods.map((m) => (
                  <li key={m.value} className="py-3">
                    <div className="flex justify-between gap-3 mb-2">
                      <Link to={`/transactions?medio=${m.value}`} className="font-medium underline decoration-line underline-offset-4">{m.label}</Link>
                      <span className="num font-semibold">{fmt(byMethod[m.value])}</span>
                    </div>
                    <Bar pct={(byMethod[m.value] / spent) * 100} />
                    <p className="text-sm text-ink-soft mt-1">{Math.round((byMethod[m.value] / spent) * 100)}% de tus gastos</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <FlightsCard flights={flights} periodId={periodId} start={start} end={end} />
          <section className="panel p-5">
            <h2 className="text-lg font-semibold mb-2">Tipos de gasto</h2>
            <dl className="divide-y divide-line">
              {([['Gastos fijos', stats.totalFixed], ['Gastos variables', stats.totalVariable],
                ['Gastos extras', stats.totalExtras]] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2.5">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className="num font-semibold">{fmt(v)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <Trend data={stats.monthlyTrend} />
        </div>
      </div>
    </div>
  )
}

// Separa lo comprado en este período de lo que se vuela en él y ya estaba pagado.
function FlightsCard({ flights, periodId, start, end }: { flights: Transaction[]; periodId: string; start: string; end: string }) {
  const sum = (list: Transaction[]) => list.reduce((s, t) => s + Number(t.amount), 0)
  const bought = flights.filter((t) => t.periodId === periodId)
  const prepaid = flights.filter((t) => t.periodId !== periodId && dayOf(t.flightDate!) >= start && dayOf(t.flightDate!) <= end)
  if (!bought.length && !prepaid.length) return null
  return (
    <section className="panel p-5">
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-lg font-semibold">Pasajes</h2>
        <Link to="/flights" className="text-petrol font-medium underline">Ver vuelos</Link>
      </div>
      <dl className="divide-y divide-line">
        <div className="flex justify-between gap-3 py-2.5"><dt className="text-ink-soft">Comprados en este período</dt><dd className="num font-semibold">{fmt(sum(bought))}</dd></div>
        <div className="flex justify-between gap-3 py-2.5"><dt className="text-ink-soft">Vuelos de este período comprados antes</dt><dd className="num font-semibold">{fmt(sum(prepaid))}</dd></div>
      </dl>
    </section>
  )
}

function Trend({ data }: { data: DashboardStats['monthlyTrend'] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expenses]))
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-semibold">Últimos períodos</h2>
      <div className="flex gap-4 text-sm text-ink-soft mt-1 mb-3">
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-petrol" />Gastos</span>
        <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-[#c2782a]" />Ingresos</span>
      </div>
      <ul className="space-y-3">
        {[...data].reverse().map((d, i) => (
          <li key={i}>
            <p className="font-medium text-sm mb-1">{d.month}</p>
            {([['Gastos', d.expenses, 'bg-petrol'], ['Ingresos', d.income, 'bg-[#c2782a]']] as const).map(([name, v, color]) => (
              <div key={name} className="flex items-center gap-2 mb-0.5">
                <div className="flex-1"><div className={`h-2.5 rounded-r ${color}`} style={{ width: `${(v / max) * 100}%` }} /></div>
                <span className="num text-sm w-24 text-right"><span className="sr-only">{name} </span>{fmt(v)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </section>
  )
}
