import { describe, expect, it } from 'vitest'
import { BOTS, runBot } from '../scripts/simulate'

describe('the harness', () => {
  it('plays the same mission for the same bot and seed', () => {
    expect(runBot('steady', 1)).toEqual(runBot('steady', 1))
  })

  it('finishes 60 seeds of every bot without throwing and under 90 turns', () => {
    for (const name of BOTS) {
      for (let seed = 1; seed <= 60; seed++) {
        const r = runBot(name, seed)
        expect(r.ending, `${name} ${seed}`).not.toBe('stuck')
        expect(r.turns, `${name} ${seed}`).toBeLessThan(90)
        expect(r.eggsByList[1], `${name} ${seed}`).toBe('winchester')
      }
    }
  })

  it('relieves a commander who declines every order, and soon', () => {
    const turns = Array.from({ length: 100 }, (_, i) => {
      const r = runBot('sitter', i + 1)
      expect(r.ending, `seed ${i + 1}`).toBe('relieved')
      return r.turns
    }).sort((a, b) => a - b)
    expect(turns[turns.length - 1]).toBeLessThanOrEqual(35)
    expect(turns[50]).toBeLessThanOrEqual(25)
  })

  it('wins more often playing steadily than at random', () => {
    const wins = (name: 'steady' | 'random') =>
      Array.from({ length: 200 }, (_, i) => runBot(name, i + 1)).filter((r) => r.ending === 'promoted').length
    expect(wins('steady')).toBeGreaterThan(wins('random'))
  })
})
