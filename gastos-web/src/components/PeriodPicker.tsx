import { usePeriodStore } from '../store/periodStore'
import { fmtShort } from '../lib/format'

export default function PeriodPicker({ className = '' }: { className?: string }) {
  const { periods, selectedPeriodId, setSelectedPeriodId } = usePeriodStore()
  if (periods.length === 0) return null
  return (
    <select aria-label="Período que estás viendo" className={`input font-semibold ${className}`}
      value={selectedPeriodId ?? ''} onChange={(e) => setSelectedPeriodId(e.target.value)}>
      {periods.map((p) => (
        <option key={p.id} value={p.id}>{p.name} ({fmtShort(p.startDate)} al {fmtShort(p.endDate)})</option>
      ))}
    </select>
  )
}
