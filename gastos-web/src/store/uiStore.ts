import { create } from 'zustand'
import type { Transaction } from '../lib/api'

interface UiStore {
  formOpen: boolean
  editing: Transaction | null
  openForm: (t?: Transaction) => void
  closeForm: () => void
  toast: { text: string; error: boolean; id: number } | null
  notify: (text: string, error?: boolean) => void
}

export const useUiStore = create<UiStore>((set, get) => ({
  formOpen: false,
  editing: null,
  openForm: (t) => set({ formOpen: true, editing: t ?? null }),
  closeForm: () => set({ formOpen: false, editing: null }),
  toast: null,
  notify: (text, error = false) => {
    const id = Date.now()
    set({ toast: { text, error, id } })
    setTimeout(() => { if (get().toast?.id === id) set({ toast: null }) }, error ? 6000 : 3000)
  },
}))
