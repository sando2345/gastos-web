import { transactionsAPI, Purchase } from '../lib/api'
import { usePeriodStore } from '../store/periodStore'
import { useUiStore } from '../store/uiStore'
import { useLoad } from '../lib/useLoad'
import { fmt, fmtFull, fmtMonth } from '../lib/format'
import { Loading, LoadError, Notice, Page, Swatch } from '../components/ui'

interface Data { purchases: Purchase[]; months: { month: string; total: number }[] }

export default function Installments() {
  const version = usePeriodStore((s) => s.version)
  const { data, error, reload } = useLoad(async () => (await transactionsAPI.installments()).data.data as Data, [version])
  return <Page title="Cuotas">{error ? <LoadError text={error} retry={reload} /> : !data ? <Loading /> : <List {...data} />}</Page>
}

function List({ purchases, months }: Data) {
  const open = purchases.filter((p) => p.pending > 0)
  const done = purchases.filter((p) => p.pending === 0).reverse()
  if (!purchases.length) {
    return <Notice title="No tienes compras en cuotas" text="Al agregar un gasto con tarjeta de crédito, elige el número de cuotas. Si ya vas pagando una compra, regístrala con su fecha original." />
  }
  return (
    <>
      {open.length === 0 ? <p className="text-ink-soft mb-6">No tienes cuotas pendientes.</p> : (
        <>
          <section className="panel p-5 mb-6">
            <p className="text-ink-soft">Te falta pagar en cuotas</p>
            <p className="num text-3xl font-bold">{fmt(open.reduce((s, p) => s + p.pending, 0))}</p>
            <h2 className="font-semibold mt-5">Según el mes de cierre</h2>
            <dl className="divide-y divide-line">
              {months.map((m) => (
                <div key={m.month} className="flex justify-between gap-3 py-2.5">
                  <dt className="text-ink-soft">{fmtMonth(`${m.month}-01`)}</dt><dd className="num font-semibold">{fmt(m.total)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <h2 className="text-lg font-semibold mb-2">Compras</h2>
          <Rows list={open} />
        </>
      )}
      {done.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer font-medium text-petrol py-2">Compras terminadas de pagar ({done.length})</summary>
          <Rows list={done} />
        </details>
      )}
    </>
  )
}

function Rows({ list }: { list: Purchase[] }) {
  const openForm = useUiStore((s) => s.openForm)
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {list.map((p) => (
        <li key={p.id}>
          <button onClick={() => openForm(p)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-ground">
            <Swatch color={p.category?.color} />
            <span className="flex-1 min-w-0">
              <span className="block font-medium">{p.description}</span>
              <span className="block text-sm">{p.current ? `Cuota ${p.current} de ${p.installmentTotal}` : `${p.installmentTotal} cuotas`}, <span className="num">{fmt(p.installment)}</span> cada una</span>
              <span className="block text-sm text-ink-soft">Comprado el {fmtFull(p.date)} por <span className="num">{fmt(p.amount)}</span></span>
            </span>
            {p.pending > 0 && <span className="text-right"><span className="block text-sm text-ink-soft">Falta</span><span className="num font-semibold">{fmt(p.pending)}</span></span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
