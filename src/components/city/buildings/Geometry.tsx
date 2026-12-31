import { Edges } from '@react-three/drei'
import { BoxGeometry, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import type { Point } from '../../../data/cityModules'

const box = new BoxGeometry(1, 1, 1)
const wall = new MeshStandardMaterial({ color: '#16344c', roughness: 0.84 })
const slab = new MeshStandardMaterial({ color: '#294764', roughness: 0.85 })
const glass = new MeshStandardMaterial({ color: '#096b88', emissive: '#058ea3', emissiveIntensity: 0.22, roughness: 0.46, metalness: 0.24 })
const windowLight = new MeshBasicMaterial({ color: '#25d9ee', toneMapped: false })
export function Block({ size, at, surface = 'wall', edge }: {
  size: Point; at: Point; surface?: 'wall' | 'slab' | 'glass' | 'light'; edge?: string
}) {
  const material = { wall, slab, glass, light: windowLight }[surface]
  return (
    <mesh position={at} scale={size} geometry={box} material={material}>
      {edge && <Edges color={edge} />}
    </mesh>
  )
}
