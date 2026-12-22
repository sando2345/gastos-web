import { Link } from 'react-router-dom'
import { transactionsAPI, budgetsAPI, Budget, DashboardStats, EXTRA_CATEGORY_ID } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useLoad } from '../lib/useLoad'
import { dayOf, daysBetween, fmt, fmtFull, fmtShort, periodForDate, today } from '../lib/format'
import NeedsPeriod from '../components/NeedsPeriod'
import { Bar, Loading, LoadError, Page, Swatch } from '../components/ui'

export default function Dashboard() {
  return <Page title="Resumen"><NeedsPeriod>{(id) => <Summary periodId={id} />}</NeedsPeriod></Page>
}

function Summary({ periodId }: { periodId: string }) {
  const { periods, version } = usePeriodStore()
  const { data, error, loading, reload } = useLoad(async () => {
    // Primero los presupuestos: al pedirlos, la API crea los del período a partir de los presupuestos base.
    const budgets: Budget[] = (await budgetsAPI.list(periodId)).data.data
    const stats: DashboardStats = (await transactionsAPI.dashboard(periodId)).data.data
    return { periodId, budgets, stats }
  }, [periodId, version])

  if (error) return <LoadError text={error} retry={reload} />
  if (!data || (loading && data.periodId !== periodId)) return <Loading />

  const { budgets, stats } = data
  const period = periods.find((p) => p.id === periodId)!
  const now = today()
  const start = dayOf(period.startDate)
  const end = dayOf(period.endDate)
  const isCurrent = start <= now && now <= end
  const totalDays = daysBetween(start, end) + 1
  const daysLeft = daysBetween(now, end) + 1
  const dayPct = ((daysBetween(start, now) + 0.5) / totalDays) * 100

  const budget = budgets.reduce((s, b) => s + Number(b.amount), 0)
  const spent = stats.totalExpenses
  const left = budget - spent
  const pct = budget > 0 ? (spent / budget) * 100 : 0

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

      <section className="panel p-5 md:p-7" aria-label="Avance del período">
        {budget > 0 ? (
          <>
            <p className="text-ink-soft">Has gastado</p>
            <p className={`num text-4xl md:text-5xl font-bold tracking-tight ${left < 0 ? 'text-over' : ''}`}>{fmt(spent)}</p>
            <p className="mt-1">de un límite de <span className="num">{fmt(budget)}</span> que definiste en <Link to="/budgets" className="text-petrol font-medium underline">tus presupuestos</Link></p>
            <div className="relative mt-9 mb-3">
              <div className="h-5 rounded bg-petrol-wash overflow-hidden">
                <div className={`h-full rounded-r ${left < 0 ? 'bg-over' : 'bg-petrol'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              {isCurrent && (
                <div className="absolute -top-1.5 h-8 w-1 -ml-0.5 rounded bg-sun ring-2 ring-white" style={{ left: `${dayPct}%` }}>
                  <span className={`absolute bottom-full mb-0.5 text-sm font-medium text-ink ${dayPct > 85 ? 'right-0' : dayPct < 15 ? 'left-0' : 'left-1/2 -translate-x-1/2'}`}>Hoy</span>
                </div>
              )}
            </div>
            <div className="flex justify-between text-sm text-ink-soft num"><span>{fmtShort(start)}</span><span>{fmtShort(end)}</span></div>
            <p className="mt-3">
              {spent === 0 ? 'Todavía no registras gastos en este período.'
                : left < 0 ? <>Te pasaste de tu límite por <strong className="num">{fmt(-left)}</strong>.</>
                : <>Usaste el {Math.round(pct)}% de tu límite.</>}
              {isCurrent && spent > 0 && left > 0 && <> Para no pasarte en {daysLeft === 1 ? 'el día que queda' : `los ${daysLeft} días que quedan`}, gasta hasta <strong className="num">{fmt(left / daysLeft)}</strong>{daysLeft > 1 && ' por día'}.</>}
            </p>
          </>
        ) : (
          <>
            <p className="text-ink-soft">Gastado en el período</p>
            <p className="num text-4xl font-bold tracking-tight">{fmt(spent)}</p>
            <p className="mt-3">Define presupuestos para comparar tus gastos con un límite. <Link to="/budgets" className="text-petrol font-semibold underline">Crear presupuesto</Link></p>
          </>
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
                      <span className="font-medium flex-1 min-w-0">{r.name}</span>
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
          <section className="panel p-5">
            <h2 className="text-lg font-semibold mb-2">Totales</h2>
            <dl className="divide-y divide-line">
              {([['Ingresos', stats.totalIncome], ['Gastos fijos', stats.totalFixed], ['Gastos variables', stats.totalVariable],
                ['Gastos extras', stats.totalExtras], ['Saldo (ingresos menos gastos)', stats.balance]] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2.5">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className={`num font-semibold ${v < 0 ? 'text-over' : ''}`}>{fmt(v)}</dd>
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
