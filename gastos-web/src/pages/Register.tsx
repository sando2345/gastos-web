import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authAPI } from '../lib/api'
import { useAuthStore } from '../store/authStore'

export default function Register() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setError('Las contraseñas no coinciden'); return }
    if (form.password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return }
    setError('')
    setLoading(true)
    try {
      const res = await authAPI.register(form.email, form.password, form.fullName)
      login(res.data.user, res.data.token)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al registrarse')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/icon-192.png" alt="" className="inline-block w-16 h-16 rounded-2xl mb-4" />
          <h1 className="text-2xl font-bold">Gastos App</h1>
          <p className="text-ink-soft mt-1">Crea tu cuenta gratis</p>
        </div>

        <div className="panel p-5 md:p-6">
          <h2 className="text-xl font-semibold mb-6">Crear cuenta</h2>

          {error && (
            <div role="alert" className="bg-over-wash text-over px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-ink-soft mb-1">Nombre completo</label>
              <input id="fullName" autoComplete="name" type="text" className="input" placeholder="Juan Pérez"
                value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-ink-soft mb-1">Email</label>
              <input id="email" autoComplete="email" type="email" className="input" placeholder="tu@email.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-ink-soft mb-1">Contraseña</label>
              <input id="password" autoComplete="new-password" type="password" className="input" placeholder="Mínimo 6 caracteres"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="confirm" className="block text-sm font-medium text-ink-soft mb-1">Confirmar contraseña</label>
              <input id="confirm" autoComplete="new-password" type="password" className="input" placeholder="Repite tu contraseña"
                value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>

          <p className="text-center text-sm text-ink-soft mt-4">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="text-petrol hover:underline font-medium">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
