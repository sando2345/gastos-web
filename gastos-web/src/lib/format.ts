import type { Period } from './api'

// La API puede devolver los montos como texto: siempre se convierten a número.
const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
export const fmt = (n: number | string) => {
  const v = Math.round(Number(n) || 0)
  return v < 0 ? `-${clp.format(-v)}` : clp.format(v)
}

export const onlyDigits = (s: string) => s.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10)
export const withThousands = (digits: string) => (digits ? Number(digits).toLocaleString('es-CL') : '')
export const toDigits = (n: number | string) => String(Math.round(Number(n) || 0))

// Las fechas se manejan como texto AAAA-MM-DD para que la zona horaria no las corra un día.
export const dayOf = (iso: string) => iso.slice(0, 10)
const pad = (n: number) => String(n).padStart(2, '0')
const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (day: string) => { const [y, m, d] = dayOf(day).split('-').map(Number); return new Date(y, m - 1, d, 12) }

export const today = () => toDay(new Date())
export const addDays = (day: string, n: number) => { const d = parse(day); d.setDate(d.getDate() + n); return toDay(d) }
export const addMonth = (day: string) => {
  const d = parse(day)
  const lastOfNext = new Date(d.getFullYear(), d.getMonth() + 2, 0, 12)
  return toDay(new Date(lastOfNext.getFullYear(), lastOfNext.getMonth(), Math.min(d.getDate(), lastOfNext.getDate()), 12))
}
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)

export const fmtShort = (day: string) => parse(day).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })
export const fmtFull = (day: string) => parse(day).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtMonth = (day: string) => {
  const s = parse(day).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
  return s[0].toUpperCase() + s.slice(1)
}
export const fmtDayHeading = (day: string) => {
  if (dayOf(day) === today()) return 'Hoy'
  if (dayOf(day) === addDays(today(), -1)) return 'Ayer'
  const s = parse(day).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
  return s[0].toUpperCase() + s.slice(1)
}

export const periodForDate = (periods: Period[], day: string) =>
  periods.find((p) => dayOf(p.startDate) <= day && day <= dayOf(p.endDate))

export const errorText = (err: any, fallback: string) =>
  err?.response?.data?.error ||
  (err?.response ? fallback : 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.')
