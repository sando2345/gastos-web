import { Plus } from 'lucide-react'
import { transactionsAPI, Transaction } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { useLoad } from '../lib/useLoad'
import { dayOf, fmt, fmtFull, fmtMonth, fmtShort, today } from '../lib/format'
import NeedsPeriod from '../components/NeedsPeriod'
import { Loading, LoadError, Notice, Page } from '../components/ui'

const lastDay = (t: Transaction) => dayOf(t.flightReturnDate || t.flightDate!)
const sum = (list: Transaction[]) => list.reduce((s, t) => s + Number(t.amount), 0)

export default function Flights() {
  const openForm = useUiStore((s) => s.openForm)
  const hasPeriod = usePeriodStore((s) => s.periods.length > 0)
  return (
    <Page title="Pasajes" action={hasPeriod && <button className="btn-primary" onClick={() => openForm(undefined, 'flight')}><Plus size={18} /> Pasaje</button>}>
      <NeedsPeriod>{() => <List />}</NeedsPeriod>
    </Page>
  )
}

function List() {
  const version = usePeriodStore((s) => s.version)
  const { data, error, reload } = useLoad(async () => (await transactionsAPI.flights()).data.data as Transaction[], [version])
  if (error) return <LoadError text={error} retry={reload} />
  if (!data) return <Loading />

  const next = data.filter((t) => lastDay(t) >= today())
  const past = data.filter((t) => lastDay(t) < today()).reverse()
  if (!data.length) return <Notice title="No tienes pasajes registrados" text="Agrega los que ya compraste para enero, febrero o cuando sea. Aquí verás tus vuelos por mes y cuánto has gastado en ellos." />

  // Cada compra aparece completa en el mes de la ida.
  const months = new Map<string, Transaction[]>()
  next.forEach((t) => { const m = dayOf(t.flightDate!).slice(0, 7); months.set(m, [...(months.get(m) ?? []), t]) })

  return (
    <>
      <section className="panel p-5 mb-6">
        <p className="text-ink-soft">Comprado en próximos vuelos</p>
        <p className="num text-3xl font-bold">{fmt(sum(next))}</p>
      </section>
      {next.length === 0 && <p className="text-ink-soft mb-6">No tienes vuelos pendientes.</p>}
      {[...months].map(([month, list]) => (
        <section key={month} className="mb-6">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="text-lg font-semibold">{fmtMonth(`${month}-01`)}</h2>
            <p className="num font-semibold">{fmt(sum(list))}</p>
          </div>
          <Rows list={list} />
        </section>
      ))}
      {past.length > 0 && (
        <details>
          <summary className="cursor-pointer font-medium text-petrol py-2">Vuelos anteriores ({past.length})</summary>
          <Rows list={past} />
        </details>
      )}
    </>
  )
}

function Rows({ list }: { list: Transaction[] }) {
  const openForm = useUiStore((s) => s.openForm)
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {list.map((t) => (
        <li key={t.id}>
          <button onClick={() => openForm(t)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-ground">
            <span className="flex-1 min-w-0">
              <span className="block font-medium">{t.flightOrigin} a {t.flightDestination}</span>
              <span className="block text-sm">Vuelas el {fmtShort(t.flightDate!)}{t.flightReturnDate && `, vuelves el ${fmtShort(t.flightReturnDate)}`}</span>
              <span className="block text-sm text-ink-soft">Comprado el {fmtFull(t.date)}{t.installmentTotal && ` en ${t.installmentTotal} cuotas`}</span>
            </span>
            <span className="num font-semibold">{fmt(t.amount)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
