import { useState, type ReactNode } from 'react'
import { ArrowLeft, Bell, LogOut, Menu, X, type LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link, NavLink } from 'react-router-dom'
import type { User } from '../api/client'
import { Brand } from '../components/ui/Brand'
import { useAuth } from '../contexts/AuthContext'
import { dateTime, useData, useWrite } from './data'
import { Button, Data, Empty, ErrorMessage, Modal } from './ui'

export function WorkspaceFrame({ user, root, title, links, children }: { user: User; root: string; title: string; links: { path: string; title: string; icon: LucideIcon }[]; children: ReactNode }) {
  const { signOut } = useAuth()
  const [error, setError] = useState<unknown>(null)
  const [menu, setMenu] = useState(false)
  const [notices, showNotices] = useState(false)
  const alerts = useData<{ id: string; text: string; readAt: string | null; createdAt: string }[]>('/notifications')
  const write = useWrite()
  const unread = alerts.data?.filter((row) => !row.readAt).length ?? 0
  return <motion.div className="business" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>
    <header className="biz-topbar">
      <div className="biz-actions">
        <Button className="biz-menu-toggle" aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}</Button>
        <Link to="/workspace" aria-label="Volver a la ciudad"><Brand /></Link>
        <span className="biz-topbar-name">{title}</span>
      </div>
      <div className="biz-actions">
        <Button variant="quiet" aria-label={`Notificaciones (${unread} sin leer)`} onClick={() => showNotices(true)}><Bell size={19} />{unread > 0 && <span className="biz-unread">{unread}</span>}</Button>
        <div className="biz-user"><span className="avatar" aria-hidden="true">{user.initials}</span><span>{user.name}<small>{user.role}</small></span></div>
        <Button variant="quiet" aria-label="Cerrar sesión" onClick={() => { setError(null); void signOut().catch(setError) }}><LogOut size={18} /></Button>
      </div>
    </header>
    <div className="biz-layout">
      <aside className={`biz-sidebar${menu ? ' biz-menu-open' : ''}`}>
        <Link className="biz-city-link" to="/workspace"><ArrowLeft size={17} />Ciudad corporativa</Link>
        <nav aria-label={title}>{links.map(({ path, title, icon: Icon }) => (
          <NavLink key={path} to={path ? `${root}/${path}` : root} end={!path} onClick={() => setMenu(false)}><Icon size={18} />{title}</NavLink>
        ))}</nav>
      </aside>
      <main className="biz-content">
        <ErrorMessage error={error} />
        {children}
      </main>
    </div>
    {notices && <Modal title="Notificaciones" onClose={() => showNotices(false)}>
      <Data source={alerts}>{(rows) => rows.length ? <ul className="biz-list">{rows.map((row) => <li key={row.id}><div><strong>{row.text}</strong><p>{dateTime(row.createdAt)}</p></div>
        {!row.readAt && <Button disabled={write.isPending} onClick={() => write.mutate({ path: `/notifications/${row.id}/read`, method: 'PATCH' })}>Marcar leída</Button>}
      </li>)}</ul> : <Empty>No tienes notificaciones.</Empty>}</Data>
      <ErrorMessage error={write.error} />
    </Modal>}
  </motion.div>
}
