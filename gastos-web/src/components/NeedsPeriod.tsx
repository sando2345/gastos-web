import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePeriodStore } from '../store/periodStore'
import { Loading, LoadError, Notice } from './ui'

// Muestra la pantalla solo cuando hay un período elegido; si no, explica qué falta.
export default function NeedsPeriod({ children }: { children: (periodId: string) => ReactNode }) {
  const { status, error, selectedPeriodId, loadPeriods } = usePeriodStore()
  if (status === 'error') return <LoadError text={error} retry={loadPeriods} />
  if (status !== 'ready') return <Loading />
  if (!selectedPeriodId) {
    return (
      <Notice title="Crea tu primer período" text="Usa las fechas de cierre de tu tarjeta. Después podrás registrar gastos y presupuestos."
        action={<Link to="/periods" className="btn-primary">Crear período</Link>} />
    )
  }
  return <>{children(selectedPeriodId)}</>
}
