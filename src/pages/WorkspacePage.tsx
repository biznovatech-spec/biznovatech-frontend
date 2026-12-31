import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { motion } from 'framer-motion'
import { Brand } from '../components/ui/Brand'
import { CorporateCity } from '../components/workspace/CorporateCity'
import { Missions } from '../components/workspace/Missions'
import { useAuth } from '../contexts/AuthContext'
import type { User } from '../api/client'
import { LIMA } from '../business/data'
import { ErrorMessage } from '../components/ui/ErrorMessage'

function greeting(hour: number) {
  if (hour < 6 || hour >= 19) return 'Buenas noches'
  if (hour < 12) return 'Buenos días'
  return 'Buenas tardes'
}

export function WorkspacePage({ user }: { user: User }) {
  const { signOut } = useAuth()
  const [now, setNow] = useState(() => new Date())
  const [error, setError] = useState<unknown>(null)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <motion.div className="workspace page-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }}>
      <header className="workspace-header">
        <div className="workspace-identity">
          <Brand />
          <span className="workspace-wordmark">Workspace</span>
        </div>
        <div className="profile">
          <span className="avatar" aria-hidden="true">{user.initials}</span>
          <span className="profile-name">{user.name} <span aria-hidden="true">·</span> {user.role}</span>
          <button className="icon-button logout" type="button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => { setError(null); void signOut().catch(setError) }}><LogOut size={17} /></button>
        </div>
      </header>
      <main className="workspace-main">
        <div className="welcome">
          <h1>{greeting(Number(new Intl.DateTimeFormat('es-PE', { timeZone: LIMA, hour: 'numeric', hourCycle: 'h23' }).format(now)))}, <span>{user.name}</span></h1>
          <p className="workspace-subtitle">Ciudad corporativa</p>
          <ErrorMessage error={error} />
        </div>
        <CorporateCity />
        <Missions user={user} date={now} />
      </main>
    </motion.div>
  )
}
