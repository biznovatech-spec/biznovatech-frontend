import { BarChart3, BriefcaseBusiness, Building2, CalendarDays, ClipboardList, FileText, GraduationCap, LayoutDashboard, ReceiptText, UsersRound, Wallet } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { User } from '../api/client'
import { Dashboard } from './Dashboard'
import { MissionsPage } from './MissionsPage'
import { CalendarPage } from './CalendarPage'
import { ClientsPage } from './ClientsPage'
import { ProjectDetail, ProjectsPage } from './ProjectsPage'
import { FinancePage } from './FinancePage'
import { QuotationsPage } from './QuotationsPage'
import { DocumentsPage } from './DocumentsPage'
import { TeamPage } from './TeamPage'
import { ReportsPage } from './ReportsPage'
import { ExternalSettings } from './ExternalSettings'
import { Empty } from './ui'
import { WorkspaceFrame } from './WorkspaceFrame'

const sections = [
  { path: '', title: 'Resumen', permission: 'dashboard.read', icon: LayoutDashboard, View: Dashboard },
  { path: 'misiones', title: 'Misiones', permission: 'missions.read', icon: ClipboardList, View: MissionsPage },
  { path: 'calendario', title: 'Calendario', permission: 'calendar.read', icon: CalendarDays, View: CalendarPage },
  { path: 'clientes', title: 'Clientes', permission: 'clients.read', icon: Building2, View: ClientsPage },
  { path: 'proyectos', title: 'Proyectos', permission: 'projects.read', icon: BriefcaseBusiness, View: ProjectsPage },
  { path: 'finanzas', title: 'Finanzas', permission: 'finances.read', icon: Wallet, View: FinancePage },
  { path: 'cotizaciones', title: 'Cotizaciones', permission: 'quotations.read', icon: ReceiptText, View: QuotationsPage },
  { path: 'documentacion', title: 'Documentación', permission: 'documents.read', icon: FileText, View: DocumentsPage },
  { path: 'equipo', title: 'Equipo', permission: 'team.read', icon: UsersRound, View: TeamPage },
  { path: 'reportes', title: 'Reportes', permission: 'reports.read', icon: BarChart3, View: ReportsPage },
  { path: 'plataforma-practicantes', title: 'Practicantes', permission: 'external.write', icon: GraduationCap, View: ExternalSettings },
]

function Restricted() { return <Empty>Tu rol no tiene acceso a esta sección.</Empty> }

export default function BusinessShell({ user }: { user: User }) {
  const root = '/workspace/gestion'
  const visible = sections.filter((section) => user.permissions.includes(section.permission))
  return <WorkspaceFrame user={user} root={root} title="Gestión empresarial" links={visible}>
        <Routes>
          {sections.map(({ path, permission, View }) => <Route key={path} index={!path} path={path || undefined} element={
            user.permissions.includes(permission) ? <View /> : !path && visible[0] ? <Navigate to={`${root}/${visible[0].path}`} replace /> : <Restricted />
          } />)}
          <Route path="proyectos/:project" element={user.permissions.includes('projects.read') ? <ProjectDetail /> : <Restricted />} />
          <Route path="*" element={<Navigate to={root} replace />} />
        </Routes>
  </WorkspaceFrame>
}
