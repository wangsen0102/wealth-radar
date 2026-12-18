export type MovementRamp = 'run' | 'ride' | 'hike'

export interface RampColors {
  low: string
  high: string
}

export const RAMPS_LIGHT: Record<MovementRamp, RampColors> = {
  run: { low: '#FFB534', high: '#FF4A26' },
  ride: { low: '#62CDF2', high: '#2456E0' },
  hike: { low: '#C9DB4A', high: '#1E7F57' },
}

export const RAMPS_DARK: Record<MovementRamp, RampColors> = {
  run: { low: '#FFC04D', high: '#FF5C3A' },
  ride: { low: '#74D6F7', high: '#4C78F2' },
  hike: { low: '#D3E35E', high: '#35A274' },
}

export function getRampColors(ramp: MovementRamp, dark: boolean): RampColors {
  return (dark ? RAMPS_DARK : RAMPS_LIGHT)[ramp]
}

export function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const num = parseInt(full, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  )
}

export function lerpColor(hexA: string, hexB: string, t: number): string {
  const x = Math.max(0, Math.min(1, t))
  const [r1, g1, b1] = hexToRgb(hexA)
  const [r2, g2, b2] = hexToRgb(hexB)
  return rgbToHex(r1 + (r2 - r1) * x, g1 + (g2 - g1) * x, b1 + (b2 - b1) * x)
}

export function mixWithColor(hex: string, targetHex: string, amount: number): string {
  return lerpColor(hex, targetHex, amount)
}

export function sampleRamp(ramp: MovementRamp, value01: number, dark: boolean): string {
  const { low, high } = getRampColors(ramp, dark)
  return lerpColor(low, high, smoothstep(value01))
}

export function resolveSignalRamp(category: string, light: 'green' | 'yellow' | 'red'): MovementRamp {
  if (light === 'green') return 'run'
  if (category.includes('银行') || category.includes('复利') || category.includes('立减')) {
    return 'hike'
  }
  return 'ride'
}

export function resolveCategoryRamp(category: string): MovementRamp {
  if (category.includes('复投') || category.includes('银行') || category.includes('利润')) {
    return 'hike'
  }
  if (category.includes('新客') || category.includes('逆回购') || category.includes('底仓')) {
    return 'ride'
  }
  return 'run'
}
