import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, LogOut } from 'lucide-react'
import { setupNav } from '../components/layout/AppLayout'
import { useAuthStore } from '../store/authStore'
import { Page } from '../components/ui'

export default function More() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  return (
    <Page title="Más">
      <div className="panel divide-y divide-line">
        {setupNav.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className="flex items-center gap-3 px-4 min-h-[56px] font-medium">
            <Icon size={20} className="text-ink-soft" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            <ChevronRight size={18} className="text-ink-soft" aria-hidden="true" />
          </Link>
        ))}
      </div>
      <p className="mt-6 font-medium">{user?.fullName}</p>
      <p className="text-ink-soft">{user?.email}</p>
      <button className="btn-secondary mt-3" onClick={() => { logout(); navigate('/login') }}><LogOut size={18} /> Cerrar sesión</button>
    </Page>
  )
}
