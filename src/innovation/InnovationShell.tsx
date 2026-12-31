import { AppWindow, BriefcaseBusiness, Kanban, Lightbulb } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { User } from '../api/client'
import { WorkspaceFrame } from '../business/WorkspaceFrame'
import { Empty } from '../business/ui'
import { AppLaunch, AppsPage } from './AppsPage'
import { IdeasPage, IdeaDetail } from './IdeasPage'
import { PortfolioDetail, PortfolioPage } from './PortfolioPage'
import { ProductDetail, ProductsPage } from './ProductsPage'
import { root } from './data'

export { AppLaunch }

const links = [
  { path: '', title: 'Portafolio', icon: BriefcaseBusiness },
  { path: 'ideas', title: 'Banco de ideas', icon: Lightbulb },
  { path: 'desarrollo', title: 'Desarrollo', icon: Kanban },
  { path: 'apps', title: 'Apps internas', icon: AppWindow },
]

export default function InnovationShell({ user }: { user: User }) {
  const allowed = user.permissions.includes('innovation.read')
  return <WorkspaceFrame user={user} root={root} title="Proyectos innovadores" links={allowed ? links : []}>
    {allowed ? <Routes>
      <Route index element={<PortfolioPage />} />
      <Route path="portafolio/:product" element={<PortfolioDetail />} />
      <Route path="ideas" element={<IdeasPage />} />
      <Route path="ideas/:idea" element={<IdeaDetail />} />
      <Route path="desarrollo" element={<ProductsPage />} />
      <Route path="desarrollo/:product" element={<ProductDetail />} />
      <Route path="apps" element={<AppsPage />} />
      <Route path="*" element={<Navigate to={root} replace />} />
    </Routes> : <Empty>Tu rol no tiene acceso a Proyectos Innovadores.</Empty>}
  </WorkspaceFrame>
}
