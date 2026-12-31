import { useRef, useState, type ComponentRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera, TOUCH, MOUSE, Vector3 } from 'three'
import type { CityModule } from '../../data/cityModules'
import { ModuleBuilding } from './ModuleBuilding'
import { CityConnections } from './CityConnections'
import { CityGrid } from './CityGrid'
import { CityGrounds } from './SiteDetails'

export type CameraCommand = { action: 'in' | 'out' | 'reset'; id: number }
const home = new Vector3(0.80, 0.72, 0.65)
const initialTarget = home.toArray()
const offset = new Vector3(12, 10.8, 12)
const start = home.clone().add(offset)

function CityCamera({ selected, command, reduced, width, height }: {
  selected: CityModule | null; command: CameraCommand; reduced: boolean; width: number; height: number
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const { camera, size } = useThree()
  const ortho = camera as OrthographicCamera
  const base = Math.min(size.width / width, size.height / height)
  const goal = useRef({ id: -1, selection: '', base: 0, zoom: 0, moving: false, target: home.clone() })
  const movement = useRef(new Vector3())
  const min = base * 0.78
  const max = base * 1.65
  const pan = Math.max(1.6, (width - 16.05) * 0.3, (height - 8.75) * 0.45)

  useFrame((_, delta) => {
    if (!controls.current) return
    const state = goal.current
    const target = controls.current.target
    const selection = selected?.id ?? ''
    const resized = base !== state.base
    if (selection !== state.selection || resized || command.id !== state.id) {
      if (resized || selection !== state.selection || command.action === 'reset') {
        state.target.copy(home)
        state.zoom = base
        if (selected) {
          state.target.set(selected.position[0], selected.status === 'reserved' ? 0.35 : 0.97, selected.position[2])
          state.zoom = base * 1.35
        }
      } else {
        state.target.copy(target)
        state.zoom = MathUtils.clamp(ortho.zoom * (command.action === 'in' ? 1.18 : 0.85), min, max)
      }
      state.base = base
      state.selection = selection
      state.id = command.id
      state.moving = true
      if (resized) ortho.zoom = base
    }
    if (!state.moving) {
      if (!selected && target.distanceToSquared(home) > pan ** 2) {
        movement.current.subVectors(target, home).setLength(pan).add(home).sub(target)
        target.add(movement.current)
        ortho.position.add(movement.current)
      }
      return
    }

    const blend = reduced ? 1 : 1 - Math.exp(-8 * delta)
    movement.current.subVectors(state.target, target).multiplyScalar(blend)
    target.add(movement.current)
    ortho.position.add(movement.current)
    ortho.zoom = MathUtils.lerp(ortho.zoom, state.zoom, blend)
    ortho.updateProjectionMatrix()
    controls.current.update()
    state.moving = target.distanceToSquared(state.target) > 0.00001 || Math.abs(ortho.zoom - state.zoom) > 0.015
  })

  return (
    <OrbitControls ref={controls} target={initialTarget} enableRotate={false} enableDamping={!reduced}
      enablePan={!selected} minZoom={min} maxZoom={max} zoomSpeed={0.55} panSpeed={0.65}
      mouseButtons={{ LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }}
      touches={{ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN }} />
  )
}

export default function CityScene({ modules, selected, onSelect, command, reduced, onUnavailable }: {
  modules: CityModule[]
  selected: CityModule | null; onSelect: (module: CityModule) => void
  command: CameraCommand; reduced: boolean; onUnavailable: () => void
}) {
  const labels = useRef<Record<string, HTMLDivElement>>({})
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  return (
    <>
      <Canvas orthographic camera={{ position: start.toArray(), near: 0.1, far: 90, zoom: 1 }}
        dpr={[1, 1.65]} gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onUnavailable, { once: true })}
        fallback={<span role="status">Vista 3D no disponible.</span>}>
        <hemisphereLight intensity={1.6} color="#bfdeff" groundColor="#7b8998" />
        <directionalLight position={[-5, 10, 3]} intensity={2.3} color="#e0edfc" />
        <directionalLight position={[8, 3, -4]} intensity={0.86} color="#328dcc" />
        <CityGrid extent={Math.max(40, ...modules.map(({ position: [x, , z] }) => Math.ceil(Math.max(Math.abs(x), Math.abs(z)) + 4) * 2))} />
        <CityConnections modules={modules} reduced={reduced} />
        <CityGrounds />
        <CityCamera selected={selected} command={command} reduced={reduced}
          width={Math.max(16.05, ...modules.filter((item) => item.published).map(({ position: [x, , z] }) => Math.abs(x - z) * Math.SQRT2 + 6))}
          height={Math.max(8.75, ...modules.filter((item) => item.published).map(({ position: [x, , z] }) => Math.abs(x + z - 1.45) * 0.76 + 5.5))} />
        {modules.map((module, index) => (
          <ModuleBuilding key={module.id} module={module} index={index} reduced={reduced} labels={labels}
            selected={selected?.id === module.id} labelActive={hovered === module.id || focused === module.id}
            onSelect={() => onSelect(module)} />
        ))}
      </Canvas>
      {modules.map((module) => {
        const plot = module.architecture === 'plot'
        const active = selected?.id === module.id
        return (
          <div key={module.id} className="module-anchor" data-side={module.labelSide} ref={(element) => {
            if (element) labels.current[module.id] = element
            else delete labels.current[module.id]
          }}>
            <span className="module-leader" aria-hidden="true" />
            <button type="button" className={`module-label${active ? ' is-selected' : ''}${plot ? ' plot-label' : ''}`}
              aria-pressed={active} onClick={() => onSelect(module)}
              onFocus={() => setFocused(module.id)} onBlur={() => setFocused(null)}
              onPointerEnter={() => setHovered(module.id)} onPointerLeave={() => setHovered(null)}>
              <module.icon size={19} aria-hidden="true" />
              <span>{module.name}{module.published && <small className="city-app-state">Activa</small>}</span>
            </button>
          </div>
        )
      })}
    </>
  )
}
