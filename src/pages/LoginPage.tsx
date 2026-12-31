import { lazy, Suspense, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '../components/ui/Brand'
import { useAuth } from '../contexts/AuthContext'

const LoginBackdrop = lazy(() => import('../components/city/LoginBackdrop'))

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await signIn(String(data.get('email')), String(data.get('password')), data.has('remember'))
      navigate('/workspace', { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.main className="login-page page-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <Suspense fallback={null}><LoginBackdrop /></Suspense>
      <section className="login-card" aria-labelledby="login-title">
        <Brand />
        <div className="login-heading">
          <h1 id="login-title">Iniciar sesión</h1>
          <p>Accede a tu espacio de trabajo</p>
        </div>
        <form className="login-form" onSubmit={submit} onChange={() => error && setError('')}>
          <div className="field">
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" name="email" type="email" autoComplete="username" placeholder="nombre@biznovatech.com" required aria-describedby={error ? 'login-error' : undefined} />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <div className="password-field">
              <input id="password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required aria-describedby={error ? 'login-error' : undefined} />
              <button type="button" className="password-toggle" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={22} /> : <Eye size={22} />}
              </button>
            </div>
          </div>
          <label className="remember"><input name="remember" type="checkbox" /> Recordarme</label>
          {error && <p id="login-error" className="login-error" role="alert">{error}</p>}
          <button className="login-submit" type="submit" disabled={busy}>{busy ? 'Iniciando sesión…' : 'Iniciar sesión'} <ArrowRight size={24} aria-hidden="true" /></button>
        </form>
        <p className="login-footer">Acceso exclusivo para el equipo</p>
      </section>
    </motion.main>
  )
}
