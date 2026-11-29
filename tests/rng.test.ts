import { describe, expect, it } from 'vitest'
import { chance, int, next, pick } from '../src/game/rng'
import { baseState } from '../src/game/state'

describe('rng', () => {
  it('gives the same sequence for the same seed', () => {
    const a = baseState(7)
    const b = baseState(7)
    const seqA = Array.from({ length: 10 }, () => next(a))
    const seqB = Array.from({ length: 10 }, () => next(b))
    expect(seqA).toEqual(seqB)
  })

  it('differs between seeds and stays in [0, 1)', () => {
    const a = baseState(1)
    const b = baseState(2)
    expect(next(a)).not.toBe(next(b))
    for (let i = 0; i < 1000; i++) {
      const n = next(a)
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(1)
    }
  })

  it('int is inclusive of both ends', () => {
    const s = baseState(3)
    const seen = new Set(Array.from({ length: 200 }, () => int(s, 2, 5)))
    expect([...seen].sort()).toEqual([2, 3, 4, 5])
  })

  it('pick chooses from the list and refuses an empty one', () => {
    const s = baseState(4)
    expect(['a', 'b', 'c']).toContain(pick(s, ['a', 'b', 'c']))
    expect(() => pick(s, [])).toThrow()
  })

  it('chance respects its probability', () => {
    const s = baseState(5)
    expect(chance(s, 0)).toBe(false)
    expect(chance(s, 1)).toBe(true)
    const hits = Array.from({ length: 4000 }, () => chance(s, 0.25)).filter(Boolean).length
    expect(hits / 4000).toBeGreaterThan(0.22)
    expect(hits / 4000).toBeLessThan(0.28)
  })
})
