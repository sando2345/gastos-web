import { useCallback, useEffect, useRef, useState } from 'react'
import { errorText } from './format'

// Carga datos y expone el error, para que una falla nunca se vea como una pantalla vacía.
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const run = useRef(0)

  const reload = useCallback(() => {
    const mine = ++run.current
    setLoading(true)
    setError('')
    fn()
      .then((d) => { if (mine === run.current) setData(d) })
      .catch((e) => { if (mine === run.current) { setData(null); setError(errorText(e, 'No se pudieron cargar los datos.')) } })
      .finally(() => { if (mine === run.current) setLoading(false) })
  }, deps)

  useEffect(() => { reload(); return () => { run.current++ } }, [reload])
  return { data, error, loading, reload }
}
