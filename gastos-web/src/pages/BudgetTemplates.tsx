import { useState } from 'react'
import { Plus } from 'lucide-react'
import { budgetTemplatesAPI, categoriesAPI, Budget, Category } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { fmt } from '../lib/format'
import BudgetForm from '../components/BudgetForm'
import { Loading, LoadError, Notice, Page, Swatch } from '../components/ui'

export default function BudgetTemplates() {
  const [form, setForm] = useState<{ editing: Budget | null } | null>(null)
  const { data, error, reload } = useLoad(async () => {
    const [t, c] = await Promise.all([budgetTemplatesAPI.list(), categoriesAPI.list()])
    return { templates: t.data.data as Budget[], categories: c.data.data as Category[] }
  }, [])
  const free = data?.categories.filter((c) => c.type === 'expense' && !data.templates.some((t) => t.categoryId === c.id)) ?? []

  return (
    <Page title="Presupuestos base"
      action={data && <button className="btn-primary" onClick={() => setForm({ editing: null })}><Plus size={18} /> Nuevo</button>}>
      <p className="text-ink-soft mb-5 max-w-prose">
        Estos montos se copian a cada período nuevo la primera vez que lo abres. Cambiarlos no modifica los períodos que ya tienen presupuestos.
      </p>
      {error ? <LoadError text={error} retry={reload} /> : !data ? <Loading /> : data.templates.length === 0 ? (
        <Notice title="No tienes presupuestos base" text="Agrega el límite de cada categoría una sola vez y se usará en todos tus períodos." />
      ) : (
        <ul className="panel divide-y divide-line overflow-hidden">
          {data.templates.map((t) => (
            <li key={t.id}>
              <button className="w-full flex items-center gap-3 px-4 min-h-[56px] text-left hover:bg-ground" onClick={() => setForm({ editing: t })}>
                <Swatch color={t.category?.color} />
                <span className="font-medium flex-1">{t.category?.name}</span>
                <span className="num font-semibold">{fmt(t.amount)}</span>
              </button>
            </li>
          ))}
          <li className="flex justify-between px-4 py-4 bg-petrol-wash font-semibold">
            <span>Total por período</span>
            <span className="num">{fmt(data.templates.reduce((s, t) => s + Number(t.amount), 0))}</span>
          </li>
        </ul>
      )}
      {form && (
        <BudgetForm what="presupuesto base" editing={form.editing} categories={free} onClose={() => setForm(null)}
          onSave={async (categoryId, amount) => {
            if (form.editing) await budgetTemplatesAPI.update(form.editing.id, { amount })
            else await budgetTemplatesAPI.create({ categoryId, amount })
            reload()
          }}
          onDelete={async () => { await budgetTemplatesAPI.delete(form.editing!.id); reload() }} />
      )}
    </Page>
  )
}
