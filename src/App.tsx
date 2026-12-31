import { AnimatePresence } from 'framer-motion'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { WorkspacePage } from './pages/WorkspacePage'
import { lazy, Suspense } from 'react'

const BusinessShell = lazy(() => import('./business/BusinessShell'))
const InnovationShell = lazy(() => import('./innovation/InnovationShell'))
const AppLaunch = lazy(() => import('./innovation/AppsPage').then(({ AppLaunch }) => ({ default: AppLaunch })))

export default function App() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const screen = ['/workspace/gestion', '/workspace/proyectos'].find((path) => location.pathname === path || location.pathname.startsWith(path + '/')) ?? location.pathname
  if (loading) return <div className="biz-app-loading" role="status">Cargando M3 Workspace…</div>

  return (
    <AnimatePresence initial={false} mode="wait">
      <Routes location={location} key={screen}>
        <Route path="/" element={user ? <Navigate to="/workspace" replace /> : <LoginPage />} />
        <Route path="/workspace" element={user ? <WorkspacePage user={user} /> : <Navigate to="/" replace />} />
        <Route path="/workspace/gestion/*" element={user
          ? <Suspense fallback={<div className="biz-app-loading" role="status">Cargando Gestión Empresarial…</div>}><BusinessShell user={user} /></Suspense>
          : <Navigate to="/" replace />} />
        <Route path="/workspace/proyectos/*" element={user
          ? <Suspense fallback={<div className="biz-app-loading" role="status">Cargando Proyectos Innovadores…</div>}><InnovationShell user={user} /></Suspense>
          : <Navigate to="/" replace />} />
        <Route path="/workspace/apps/:app" element={user
          ? <Suspense fallback={<div className="biz-app-loading" role="status">Cargando aplicación…</div>}><AppLaunch /></Suspense>
          : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to={user ? '/workspace' : '/'} replace />} />
      </Routes>
    </AnimatePresence>
  )
}
