import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { AdditiveBlending, CanvasTexture, DataTexture, LinearFilter, PlaneGeometry, RGBAFormat, SRGBColorSpace, TextureLoader } from 'three'
import type { Point } from '../../data/cityModules'
import { PlatformOutline } from './CityGrid'
import { ArchitectureMesh, type Part } from './buildings/ArchitectureMesh'

export const siteWidth = 3.9
export const siteDepth = 3.46
export const hubPosition: Point = [0.35, 0, 0.62]
export const hubBaseWidth = 2.67

const glowGeometry = new PlaneGeometry(1, 1)
const resolution = 32
const pixels = new Uint8Array(resolution * resolution * 4)
for (let i = 0; i < resolution * resolution; i++) {
  const x = (i % resolution + 0.5) / resolution * 2 - 1
  const y = (Math.floor(i / resolution) + 0.5) / resolution * 2 - 1
  const alpha = Math.max(0, 1 - Math.hypot(x, y)) ** 2
  pixels.set([255, 255, 255, Math.round(alpha * 255)], i * 4)
}
const falloff = new DataTexture(pixels, resolution, resolution, RGBAFormat)
falloff.minFilter = LinearFilter
falloff.magFilter = LinearFilter
falloff.needsUpdate = true

export function GroundGlow({ at, width, depth, opacity = 0.34, color = '#11bde8' }: {
  at: Point; width: number; depth: number; opacity?: number; color?: string
}) {
  return (
    <mesh position={at} rotation-x={-Math.PI / 2} scale={[width, depth, 1]} geometry={glowGeometry} raycast={() => undefined}>
      <meshBasicMaterial map={falloff} color={color} opacity={opacity} transparent depthWrite={false}
        blending={AdditiveBlending} toneMapped={false} />
    </mesh>
  )
}

function landscape(structure: Part[], trees: Part[], x: number, z: number, scale: number, y = 0.18) {
  structure.push({ at: [x, y + 0.105 * scale, z], size: [0.027 * scale, 0.21 * scale, 0.027 * scale], color: '#4d4842' })
  trees.push(
    { at: [x, y + 0.29 * scale, z], size: [0.24 * scale, 0.34 * scale, 0.23 * scale], color: '#344c40' },
    { at: [x - 0.071 * scale, y + 0.22 * scale, z + 0.041 * scale], size: [0.17 * scale, 0.21 * scale, 0.19 * scale], color: '#263e36', yaw: 1.1 },
    { at: [x + 0.065 * scale, y + 0.27 * scale, z - 0.047 * scale], size: [0.17 * scale, 0.25 * scale, 0.19 * scale], color: '#47634d', yaw: 0.65 },
    { at: [x + 0.019 * scale, y + 0.327 * scale, z + 0.077 * scale], size: [0.15 * scale, 0.17 * scale, 0.16 * scale], color: '#3e5a4b', yaw: 0.41 },
  )
}

const grounds: { structure: Part[]; trees: Part[]; windows: Part[] } = {
  structure: [
    { at: [0, 0.07, 0], size: [siteWidth, 0.14, siteDepth], color: '#2d455a' },
    { at: [0, 0.151, 0], size: [siteWidth - 0.055, 0.034, siteDepth - 0.055], color: '#455768' },
    { at: [0, 0.172, 0], size: [siteWidth - 0.24, 0.024, siteDepth - 0.24], color: '#334758' },
    { at: [0.06, 0.182, 1.14], size: [1.38, 0.015, 0.98], color: '#526577' },
    { at: [0, 0.182, 1.61], size: [siteWidth - 0.12, 0.018, 0.16], color: '#536a7a' },
  ],
  trees: [],
  windows: [],
}

for (const sign of [-1, 1]) {
  const x = sign * 1.69
  grounds.structure.push(
    { at: [x, 0.197, -0.04], size: [0.35, 0.077, 2.55], color: '#556272' },
    { at: [x, 0.239, -0.04], size: [0.29, 0.022, 2.47], color: '#203730' },
    { at: [sign * 1.05, 0.216, 1.37], size: [0.63, 0.082, 0.36], color: '#546674' },
    { at: [sign * 1.05, 0.26, 1.37], size: [0.565, 0.012, 0.30], color: '#233a36' },
  )
  for (const [index, z] of [-1.04, -0.49, 0.28, 0.99].entries()) {
    landscape(grounds.structure, grounds.trees, x, z, 0.72 + (index % 3) * 0.15, 0.25)
  }
  landscape(grounds.structure, grounds.trees, sign * 1.09, 1.37, 0.82, 0.26)
  const lamp = sign * 1.52
  grounds.structure.push(
    { at: [lamp, 0.345, 1.57], size: [0.023, 0.32, 0.023], color: '#657481' },
    { at: [lamp - sign * 0.034, 0.511, 1.57], size: [0.084, 0.027, 0.04], color: '#778899' },
  )
  grounds.windows.push({ at: [lamp - sign * 0.052, 0.493, 1.57], size: [0.035, 0.014, 0.029], color: '#b1d6e4' })
}
for (let row = 0; row < 5; row++) {
  grounds.structure.push({ at: [0.06, 0.193, 0.75 + row * 0.16], size: [1.38, 0.005, 0.015], color: '#303e4e' })
}

export function BuildingSite({ active }: { active: boolean }) {
  return (
    <>
      <GroundGlow at={[0, 0.007, 0]} width={6.35} depth={5.4} opacity={active ? 0.47 : 0.21} />
      <ArchitectureMesh {...grounds} />
      <PlatformOutline width={siteWidth} depth={siteDepth} height={0.073} color={active ? '#67dae9' : '#4c758c'} />
      <GroundGlow at={[-1.47, 0.191, 1.52]} width={0.94} depth={0.74} opacity={0.43} color="#a2cde6" />
      <GroundGlow at={[1.47, 0.191, 1.52]} width={0.94} depth={0.74} opacity={0.43} color="#a2cde6" />
      <GroundGlow at={[0.13, 0.197, 1.05]} width={1.72} depth={1.2} opacity={0.24} color="#9cdef1" />
    </>
  )
}

const park: { structure: Part[]; trees: Part[] } = {
  structure: [
    { at: [0, 0.047, 0], size: [1.35, 0.082, 0.55], color: '#324859' },
    { at: [0, 0.096, 0], size: [1.23, 0.027, 0.445], color: '#253b34' },
  ],
  trees: [],
}
for (const [x, scale] of [[-0.42, 1.15], [-0.08, 0.86], [0.33, 1.04]]) {
  landscape(park.structure, park.trees, x, 0, scale, 0.11)
}

const islands: Point[] = [[-4.05, 0, 1.4], [0.7, 0, -3.77], [5.1, 0, -4.25], [1.1, 0, 5.9]]

const hub: { structure: Part[]; windows: Part[] } = {
  structure: [
    { at: [0, 0.046, 0], size: [hubBaseWidth, 0.09, hubBaseWidth], color: '#172e44' },
    { at: [0, 0.135, 0], size: [2.46, 0.13, 2.46], color: '#13283b' },
    { at: [0, 0.297, 0], size: [2.24, 0.27, 2.24], color: '#18374b' },
  ],
  windows: [
    { at: [0, 0.215, 0], size: [2.25, 0.072, 2.25], color: '#17d9f4' },
    { at: [0, 0.102, 0], size: [2.47, 0.018, 2.47], color: '#286079' },
  ],
}

function HubLogo() {
  const official = useLoader(TextureLoader, '/logo-only.svg')
  const logo = useMemo(() => {
    const image = official.image as HTMLImageElement
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')!
    // Crop the two parts of the official SVG separately so the M, rather than
    // the combined mark, is centered on the platform.
    context.drawImage(image, 65, 100, 355, 260, 95, 70, 355, 260)
    const superscriptScale = 0.68
    context.drawImage(image, 424, 46, 62, 84, 454, 54, 62 * superscriptScale, 84 * superscriptScale)
    context.globalCompositeOperation = 'source-in'
    const cyan = context.createLinearGradient(0, 0, 0, canvas.height)
    cyan.addColorStop(0, '#6fefff')
    cyan.addColorStop(1, '#06c8e7')
    context.fillStyle = cyan
    context.fillRect(0, 0, canvas.width, canvas.height)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [official])
  useEffect(() => () => logo.dispose(), [logo])

  return <group rotation-y={Math.PI / 4}>
    <mesh position-y={0.436} rotation-x={-Math.PI / 2} scale={[1.64, 1.9, 1]} geometry={glowGeometry}>
      <meshBasicMaterial map={logo} transparent depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  </group>
}

function ConnectionHub() {
  return <group position={hubPosition}>
    <GroundGlow at={[0, 0.013, 0]} width={5.65} depth={5.65} opacity={0.83} />
    <ArchitectureMesh {...hub} />
    <mesh position-y={0.434} rotation-x={-Math.PI / 2} scale={[2.22, 2.22, 1]} geometry={glowGeometry}>
      <meshBasicMaterial color="#0d2434" toneMapped={false} />
    </mesh>
    <PlatformOutline width={hubBaseWidth} depth={hubBaseWidth} height={0.063} color="#2195a9" />
    <PlatformOutline width={2.24} depth={2.24} height={0.437} color="#548798" />
    <Line points={[[-1.12, 0.44, 0.38], [-1.12, 0.58, 0.38], [-1.12, 0.58, -1.12],
      [0.38, 0.58, -1.12], [0.38, 0.44, -1.12]]} color="#1faeca" lineWidth={1.65} toneMapped={false} />
    <group rotation-y={Math.PI / 4}>
      {[-1, 1].map((side) => <Line key={side}
        points={[[side * 1.04, 0.53, -1.11], [side * 1.04, 0.81, -1.11], [side * 0.79, 0.81, -1.11]]}
        color="#65e0ef" lineWidth={2} toneMapped={false} />)}
    </group>
    <HubLogo />
  </group>
}

export function CityGrounds() {
  return (
    <>
      {islands.map((point, index) => (
        <group key={point[0]} position={point} rotation-y={index % 2 ? 0 : Math.PI / 2}>
          <ArchitectureMesh {...park} />
        </group>
      ))}
      <ConnectionHub />
    </>
  )
}
