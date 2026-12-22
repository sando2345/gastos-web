import { create } from 'zustand'
import { periodsAPI, Period } from '../lib/api'
import { errorText, periodForDate, today } from '../lib/format'

interface PeriodStore {
  periods: Period[]
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: string
  selectedPeriodId: string | null
  version: number // sube cada vez que cambian los datos, para refrescar las pantallas
  setSelectedPeriodId: (id: string | null) => void
  loadPeriods: () => Promise<void>
  bump: () => void
  reset: () => void
}

const initial = { periods: [], status: 'idle' as const, error: '', selectedPeriodId: null, version: 0 }

export const usePeriodStore = create<PeriodStore>((set, get) => ({
  ...initial,
  setSelectedPeriodId: (id) => set({ selectedPeriodId: id }),
  loadPeriods: async () => {
    if (get().status !== 'ready') set({ status: 'loading', error: '' })
    try {
      const periods: Period[] = (await periodsAPI.list()).data.data
      const current = get().selectedPeriodId
      // Al abrir la app se muestra el período que contiene el día de hoy.
      const selected = periods.some((p) => p.id === current)
        ? current
        : (periodForDate(periods, today()) ?? periods[0])?.id ?? null
      set({ periods, status: 'ready', selectedPeriodId: selected })
    } catch (err) {
      set({ status: 'error', error: errorText(err, 'No se pudieron cargar los períodos.') })
    }
  },
  bump: () => set((s) => ({ version: s.version + 1 })),
  reset: () => set(initial),
}))
