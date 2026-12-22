import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Home, ArrowLeftRight, Target, Tags, Calendar, ClipboardList, CreditCard, LogOut, Menu, Plane, Plus, Send } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { usePeriodStore } from '../../store/periodStore'
import { useUiStore } from '../../store/uiStore'
import PeriodPicker from '../PeriodPicker'
import PurchaseForm from '../PurchaseForm'
import TransactionForm from '../TransactionForm'
import { Toast } from '../ui'

export const mainNav = [
  { to: '/dashboard', icon: Home, label: 'Resumen' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Movimientos' },
  { to: '/budgets', icon: Target, label: 'Presupuestos' },
]
export const setupNav = [
  { to: '/installments', icon: CreditCard, label: 'Cuotas' },
  { to: '/flights', icon: Plane, label: 'Pasajes' },
  { to: '/periods', icon: Calendar, label: 'Períodos' },
  { to: '/budget-templates', icon: ClipboardList, label: 'Presupuestos base' },
  { to: '/categories', icon: Tags, label: 'Categorías' },
  { to: '/telegram', icon: Send, label: 'Telegram' },
]
const PERIOD_PAGES = mainNav.map((n) => n.to)

function Tab({ to, icon: Icon, label, active }: { to: string; icon: typeof Home; label: string; active?: boolean }) {
  return (
    <NavLink to={to} className={({ isActive }) =>
      `flex flex-col items-center justify-center gap-0.5 min-h-[60px] text-xs font-medium ${isActive || active ? 'text-petrol' : 'text-ink-soft'}`}>
      <Icon size={22} aria-hidden="true" />{label}
    </NavLink>
  )
}

export default function AppLayout() {
  const { user, logout } = useAuthStore()
  const { loadPeriods, periods } = usePeriodStore()
  const { formOpen, editing, openForm } = useUiStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => { loadPeriods() }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const add = () => (periods.length ? openForm() : navigate('/periods'))
  const showPicker = PERIOD_PAGES.includes(pathname) && periods.length > 0

  return (
    <div className="min-h-[100dvh] md:pl-60">
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-60 bg-white border-r border-line flex-col p-4">
        <div className="flex items-center gap-3 px-2 pb-5">
          <img src="/icon-192.png" alt="" className="w-9 h-9 rounded-lg" />
          <span className="font-bold">Gastos App</span>
        </div>
        <button className="btn-primary w-full mb-5" onClick={add}><Plus size={18} /> Agregar</button>
        <nav className="flex-1 overflow-auto" aria-label="Principal">
          {[...mainNav, ...setupNav].map(({ to, icon: Icon, label }, i) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `flex items-center gap-3 px-3 min-h-[44px] rounded-lg font-medium ${i === mainNav.length ? 'mt-5' : ''} ${
                isActive ? 'bg-petrol-wash text-petrol-deep' : 'text-ink-soft hover:bg-ground'}`}>
              <Icon size={18} aria-hidden="true" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line pt-3">
          <p className="px-3 font-medium truncate">{user?.fullName}</p>
          <p className="px-3 text-sm text-ink-soft truncate">{user?.email}</p>
          <button onClick={() => { logout(); navigate('/login') }} className="flex items-center gap-2 px-3 min-h-[44px] text-ink-soft hover:text-ink">
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {showPicker && (
        <div className="sticky top-0 z-20 bg-petrol-deep px-4 pb-2 md:bg-ground md:px-0"
          style={{ paddingTop: 'calc(.5rem + env(safe-area-inset-top))' }}>
          <div className="max-w-5xl mx-auto md:px-8"><PeriodPicker className="md:max-w-sm" /></div>
        </div>
      )}

      <main className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8"><Outlet /></main>

      <nav aria-label="Principal" className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-white border-t border-line grid grid-cols-5"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <Tab {...mainNav[0]} />
        <Tab {...mainNav[1]} />
        <div className="flex justify-center">
          <button onClick={add} aria-label="Agregar gasto o ingreso"
            className="w-14 h-14 -mt-4 rounded-full bg-petrol text-white flex items-center justify-center border-4 border-white active:bg-petrol-deep">
            <Plus size={26} />
          </button>
        </div>
        <Tab {...mainNav[2]} />
        <Tab to="/more" icon={Menu} label="Más" active={setupNav.some((n) => n.to === pathname)} />
      </nav>

      {formOpen && (editing?.installmentGroup ? <PurchaseForm key={editing.id} purchase={editing} /> : <TransactionForm key={editing?.id ?? 'new'} editing={editing} />)}
      <Toast />
    </div>
  )
}
