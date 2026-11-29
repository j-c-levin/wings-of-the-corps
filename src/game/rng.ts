import type { GameState } from './types'

export function next(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0
  let t = s.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function int(s: GameState, lo: number, hi: number): number {
  return lo + Math.floor(next(s) * (hi - lo + 1))
}

export function pick<T>(s: GameState, xs: T[]): T {
  if (xs.length === 0) throw new Error('pick from empty list')
  return xs[Math.floor(next(s) * xs.length)]
}

export function chance(s: GameState, p: number): boolean {
  return next(s) < p
}
