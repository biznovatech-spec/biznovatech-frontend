import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useReducedMotion, AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, BriefcaseBusiness, Building2, Boxes, FlaskConical, GraduationCap, Link2, LocateFixed, Minus, Plus, RadioTower, UsersRound, Warehouse, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cityModules, type CityModule } from '../../data/cityModules'
import { useWebGL } from '../../hooks/useWebGL'
import { SceneBoundary } from '../city/SceneBoundary'
import type { CameraCommand } from '../city/CityScene'
import { useData, type External } from '../../business/data'
import { useAuth } from '../../contexts/AuthContext'

const CityScene = lazy(() => import('../city/CityScene'))

const externalIcons: Record<string, CityModule['icon']> = { graduation: GraduationCap, people: UsersRound, briefcase: BriefcaseBusiness, link: Link2 }
type Published = { id: string; name: string; architecture: string; url: string | null; productId: string | null; building: { positionX: number; positionZ: number } | null }
const catalog: Record<string, Pick<CityModule, 'architecture' | 'scale' | 'roofAnchor' | 'color' | 'icon'>> = {
  CORPORATE: { architecture: 'tower', scale: [0.85, 0.84, 0.86], roofAnchor: [0.31, 1.82, -0.19], color: '#23c7ed', icon: Building2 },
  TECH_TOWER: { architecture: 'tower', scale: [0.69, 1.23, 0.68], roofAnchor: [0.2, 2.66, -0.15], color: '#59b7ff', icon: RadioTower },
  OPERATIONS: { architecture: 'campus', scale: [0.97, 0.81, 0.9], roofAnchor: [-0.6, 1.59, -0.06], color: '#40d5de', icon: Boxes },
  LABORATORY: { architecture: 'laboratory', scale: [0.89, 0.87, 0.84], roofAnchor: [0.45, 2.15, 0.40], color: '#45cfff', icon: FlaskConical },
  STORAGE: { architecture: 'campus', scale: [1, 0.53, 0.94], roofAnchor: [-0.65, 1.05, -0.06], color: '#68c9fb', icon: Warehouse },
  MODULAR: { architecture: 'laboratory', scale: [0.79, 0.61, 0.96], roofAnchor: [0.4, 1.52, 0.45], color: '#35e1cc', icon: Boxes },
}

function ModuleCards({ modules, onSelect, selected }: { modules: CityModule[]; onSelect: (module: CityModule) => void; selected: CityModule | null }) {
  return (
    <div className="module-cards">
      {modules.map((module) => (
        <button type="button" className="module-card" key={module.id} onClick={() => onSelect(module)} aria-pressed={selected?.id === module.id}>
          <module.icon size={27} aria-hidden="true" />
          <span>{module.name}{module.published && <small className="city-app-state">Activa</small>}</span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

export function CorporateCity() {
  const navigate = useNavigate()
  const canPublish = useAuth().user?.permissions.includes('innovation.publish')
  const external = useData<External>('/external-applications/practicantes')
  const published = useData<Published[]>('/innovation/apps/city')
  const modules = useMemo<CityModule[]>(() => [
    ...cityModules.map((module) => {
      const app = external.data
      if (app && module.id === 'practicantes') return { ...module, name: app.name, icon: externalIcons[app.icon] ?? module.icon }
      if (canPublish && module.id === 'nueva-app') return { ...module, futureRoute: '/workspace/proyectos/apps' }
      return module
    }),
    ...(published.data ?? []).flatMap((app): CityModule[] => app.building ? [{
      ...(catalog[app.architecture] ?? catalog.CORPORATE),
      id: `app-${app.id}`, name: app.name, position: [app.building.positionX, 0, app.building.positionZ],
      labelSide: app.building.positionX >= app.building.positionZ ? 'left' : 'right', status: 'planned', published: true,
      futureRoute: app.productId ? `/workspace/apps/${app.id}` : null, externalUrl: app.url,
    }] : []),
  ], [external.data, published.data, canPublish])
  const webGL = useWebGL()
  const reduced = Boolean(useReducedMotion())
  const [contextLost, setContextLost] = useState(false)
  const [selected, setSelected] = useState<CityModule | null>(null)
  const [notice, setNotice] = useState('')
  const [command, setCommand] = useState<CameraCommand>({ action: 'reset', id: 0 })
  const unavailable = useCallback(() => setContextLost(true), [])

  function cameraAction(action: CameraCommand['action']) {
    if (action === 'reset') setSelected(null)
    setCommand((current) => ({ action, id: current.id + 1 }))
  }

  function selectModule(module: CityModule) {
    if (module.externalUrl) {
      window.open(module.externalUrl, '_blank', 'noopener,noreferrer')
      setNotice('El vínculo se abrió en una pestaña nueva.')
    } else if (module.id === 'practicantes' && external.data?.active && external.data.url) {
      window.open(external.data.url, '_blank', 'noopener,noreferrer')
      setNotice('El vínculo se abrió en una pestaña nueva.')
    } else if (module.id === 'practicantes') {
      setNotice(external.isError ? 'No se pudo consultar el vínculo de la plataforma.' : 'La plataforma está pendiente de vinculación.')
    } else if (module.status === 'reserved' && !module.futureRoute) {
      setNotice('Espacio reservado para una próxima aplicación.')
    } else {
      setNotice(`Abriendo ${module.name}…`)
    }
    setSelected(module)
  }

  useEffect(() => {
    if (!selected) return
    const route = selected.id === 'practicantes' ? null : selected.futureRoute
    const timer = window.setTimeout(() => {
      if (route) navigate(route)
      else setSelected(null)
    }, route ? (reduced || !webGL || contextLost ? 0 : 520) : 6500)
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [selected, navigate, reduced, webGL, contextLost])

  const cards = <ModuleCards modules={modules} onSelect={selectModule} selected={selected} />

  return (
    <section className="corporate-city" aria-label="Ciudad corporativa interactiva">
      {webGL && !contextLost ? (
        <SceneBoundary fallback={cards}>
          <Suspense fallback={<div className="city-loading" role="status">Cargando ciudad…</div>}>
            <motion.div className="city-viewport" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.6 }}>
              <CityScene modules={modules} selected={selected} command={command} reduced={reduced} onSelect={selectModule} onUnavailable={unavailable} />
            </motion.div>
            <div className="city-frame" aria-hidden="true" />
            <div className="camera-controls" role="group" aria-label="Controles de cámara">
              <button type="button" onClick={() => cameraAction('reset')} aria-label="Restablecer vista" title="Restablecer vista"><LocateFixed size={17} /></button>
              <button type="button" onClick={() => cameraAction('out')} aria-label="Alejar" title="Alejar"><Minus size={17} /></button>
              <button type="button" onClick={() => cameraAction('in')} aria-label="Acercar" title="Acercar"><Plus size={17} /></button>
            </div>
          </Suspense>
        </SceneBoundary>
      ) : cards}
      <div className="module-live" role="status" aria-live="polite">
        <AnimatePresence>
          {selected && (
            <motion.div key={selected.id} className="module-notice" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
              <selected.icon size={21} aria-hidden="true" />
              <div>
                <strong>{selected.name}</strong>
                <p>{notice}</p>
              </div>
              <button type="button" aria-label="Cerrar aviso" onClick={() => setSelected(null)}><X size={18} /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
