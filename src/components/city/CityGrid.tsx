import { Line } from '@react-three/drei'
import type { Point } from '../../data/cityModules'

export function CityGrid({ extent = 42 }: { extent?: number }) {
  return <gridHelper args={[extent, extent, '#103349', '#102a3e']} position={[0, -0.025, 0]} />
}

export function PlatformOutline({ width, depth, height, color, dashed = false }: {
  width: number; depth: number; height: number; color: string; dashed?: boolean
}) {
  const x = width / 2
  const z = depth / 2
  const points: Point[] = [[-x, height, -z], [x, height, -z], [x, height, z], [-x, height, z], [-x, height, -z]]
  return <Line points={points} color={color} lineWidth={dashed ? 1.8 : 2} dashed={dashed} dashSize={0.17} gapSize={0.11} toneMapped={false} />
}
