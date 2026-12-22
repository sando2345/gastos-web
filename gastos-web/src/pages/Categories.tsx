import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { categoriesAPI, Category } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { errorText } from '../lib/format'
import { Loading, LoadError, Page, Sheet, Swatch, TypeToggle } from '../components/ui'

const COLORS = [
  '#6366f1', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#10b981', '#06b6d4',
  '#84cc16', '#a3e635', '#6b7280', '#dc2626', '#0ea5e9',
]

export default function Categories() {
  const [form, setForm] = useState<{ editing: Category | null } | null>(null)
  const { data, error, reload } = useLoad(async () => (await categoriesAPI.list()).data.data as Category[], [])

  return (
    <Page title="Categorías" action={data && <button className="btn-primary" onClick={() => setForm({ editing: null })}><Plus size={18} /> Nueva</button>}>
      {error ? <LoadError text={error} retry={reload} /> : !data ? <Loading /> : (
        <div className="grid md:grid-cols-2 gap-6 items-start">
          {(['expense', 'income'] as const).map((type) => (
            <section key={type}>
              <h2 className="font-semibold mb-2">{type === 'expense' ? 'Gastos' : 'Ingresos'}</h2>
              <ul className="panel divide-y divide-line overflow-hidden">
                {data.filter((c) => c.type === type).map((c) => (
                  <li key={c.id}>
                    <button disabled={c.isDefault} onClick={() => setForm({ editing: c })}
                      className="w-full flex items-center gap-3 px-4 min-h-[52px] text-left enabled:hover:bg-ground">
                      <Swatch color={c.color} />
                      <span className="font-medium flex-1">{c.name}</span>
                      {c.isDefault && <span className="text-sm text-ink-soft">Predefinida</span>}
                    </button>
                  </li>
                ))}
                {!data.some((c) => c.type === type) && <li className="px-4 py-4 text-ink-soft">No hay categorías todavía.</li>}
              </ul>
            </section>
          ))}
        </div>
      )}
      {form && <CategoryForm editing={form.editing} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload() }} />}
    </Page>
  )
}

function CategoryForm({ editing, onClose, onSaved }: { editing: Category | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: editing?.name ?? '', icon: editing?.icon ?? 'wallet', color: editing?.color ?? COLORS[0], type: editing?.type ?? ('expense' as 'income' | 'expense'),
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true)
    setError('')
    try { await action(); onSaved() } catch (err) { setError(errorText(err, fallback)); setBusy(false) }
  }

  return (
    <Sheet title={editing ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault()
        run(() => (editing ? categoriesAPI.update(editing.id, form) : categoriesAPI.create(form)), 'No se pudo guardar la categoría.')
      }}>
        {!editing && <TypeToggle options={['expense', 'income'] as const} value={form.type} onChange={(type) => setForm({ ...form, type })} />}
        <div>
          <label className="label" htmlFor="c-name">Nombre</label>
          <input id="c-name" type="text" className="input" placeholder="Ej.: Pasajes de avión" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <fieldset>
          <legend className="label">Color</legend>
          <div className="grid grid-cols-5 gap-2 max-w-xs">
            {COLORS.map((c, i) => (
              <button key={c} type="button" aria-label={`Color ${i + 1}`} aria-pressed={form.color === c} onClick={() => setForm({ ...form, color: c })}
                className={`h-11 rounded-lg ${form.color === c ? 'ring-2 ring-offset-2 ring-ink' : ''}`} style={{ backgroundColor: c }} />
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="bg-over-wash text-over rounded-lg px-3 py-2">{error}</p>}
        <div className="flex gap-3">
          {editing && (
            <button type="button" className="btn-danger" disabled={busy}
              onClick={() => confirm(`¿Eliminar la categoría ${editing.name}?`) && run(() => categoriesAPI.delete(editing.id), 'No se pudo eliminar la categoría.')}>
              <Trash2 size={18} /> Eliminar
            </button>
          )}
          <button type="submit" className="btn-primary flex-1" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Sheet>
  )
}
