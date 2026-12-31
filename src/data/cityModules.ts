import { Building2, FlaskConical, GraduationCap, Plus } from 'lucide-react'

export type Point = [number, number, number]

export type CityModule = {
  id: string
  name: string
  architecture: 'tower' | 'laboratory' | 'campus' | 'plot'
  position: Point
  roofAnchor: Point
  labelSide: 'left' | 'right'
  color: string
  icon: typeof Plus
  status: 'planned' | 'reserved'
  futureRoute: string | null
  externalUrl?: string | null
  scale?: Point
  published?: boolean
}

export const cityModules: CityModule[] = [
  { id: 'gestion', name: 'Gestión empresarial', architecture: 'tower', position: [-1.65, 0, 4.15], roofAnchor: [0.31, 2.16, -0.19], labelSide: 'left', color: '#23c7ed', icon: Building2, status: 'planned', futureRoute: '/workspace/gestion' },
  { id: 'proyectos', name: 'Proyectos innovadores', architecture: 'laboratory', position: [-2.19, 0, -2.54], roofAnchor: [0.5, 2.45, 0.48], labelSide: 'right', color: '#21e1f4', icon: FlaskConical, status: 'planned', futureRoute: '/workspace/proyectos' },
  { id: 'practicantes', name: 'Practicantes', architecture: 'campus', position: [4.15, 0, -1.75], roofAnchor: [-0.65, 1.96, -0.06], labelSide: 'right', color: '#23c7ed', icon: GraduationCap, status: 'planned', futureRoute: '/workspace/practicantes' },
  { id: 'nueva-app', name: 'Nueva app', architecture: 'plot', position: [5.45, 0, 2.75], roofAnchor: [0, 0.08, -0.58], labelSide: 'right', color: '#23c7ed', icon: Plus, status: 'reserved', futureRoute: null },
]
