import { describe, expect, it } from 'vitest'
import { EXPECT_SHARE, RELIEF_FROM, RENOWN_GOAL, UNDER_LIMIT } from '../src/game/balance'
import {
  FIGURES,
  PATRON_A_ID,
  PATRON_B_ID,
  STARTING_OFFICERS,
} from '../src/game/content/cast'
import {
  baseState,
  checkEnding,
  dragon,
  figure,
  freeDragons,
  gainRenown,
  moveTier,
  officer,
} from '../src/game/state'
import type { Dragon, GameState } from '../src/game/types'

const mkDragon = (id: string, over: Partial<Dragon> = {}): Dragon => ({
  id,
  name: id,
  breed: 'winchester',
  captainId: 'reeve',
  temper: 'proud',
  awayUntil: null,
  mendingUntil: null,
  ...over,
})

describe('baseState', () => {
  it('starts empty with the cast loaded', () => {
    const s = baseState(1)
    expect(s.dragons).toEqual([])
    expect(s.renown).toBe(0)
    expect(s.phase).toBe('event')
    expect(s.current).toBeNull()
    expect(s.figures.length).toBeGreaterThanOrEqual(6)
    expect(s.officers).toHaveLength(STARTING_OFFICERS.length)
  })

  it('survives a JSON round trip', () => {
    const s = baseState(1)
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  })

  it('does not share cast objects between states', () => {
    const a = baseState(1)
    const b = baseState(1)
    figure(a, PATRON_A_ID).tier = -3
    expect(figure(b, PATRON_A_ID).tier).toBe(1)
  })
})

describe('cast', () => {
  it('has the shape the opening needs', () => {
    expect(FIGURES.length).toBeLessThanOrEqual(8)
    expect(FIGURES.filter((f) => f.role === 'rival')).toHaveLength(2)
    expect(FIGURES.filter((f) => f.role === 'admiralty').length).toBeGreaterThanOrEqual(1)
    expect(new Set(FIGURES.map((f) => f.id)).size).toBe(FIGURES.length)
    expect(FIGURES.every((f) => f.blurb.length > 0 && /^[a-z]+$/.test(f.id))).toBe(true)
  })

  it('starts patron A at +1, patron B at 0, and gives each one kin', () => {
    const s = baseState(1)
    expect(figure(s, PATRON_A_ID).tier).toBe(1)
    expect(figure(s, PATRON_B_ID).tier).toBe(0)
    expect(STARTING_OFFICERS.filter((o) => o.kinOf === PATRON_A_ID)).toHaveLength(1)
    expect(STARTING_OFFICERS.filter((o) => o.kinOf === PATRON_B_ID)).toHaveLength(1)
    expect(STARTING_OFFICERS.filter((o) => o.kinOf === null).length).toBeGreaterThanOrEqual(3)
  })
})

describe('lookups', () => {
  it('finds entities and throws on unknown ids', () => {
    const s = baseState(1)
    s.dragons.push(mkDragon('d1'))
    expect(figure(s, PATRON_A_ID).id).toBe(PATRON_A_ID)
    expect(officer(s, 'reeve').id).toBe('reeve')
    expect(dragon(s, 'd1').id).toBe('d1')
    expect(() => figure(s, 'nobody')).toThrow()
    expect(() => officer(s, 'nobody')).toThrow()
    expect(() => dragon(s, 'nobody')).toThrow()
  })
})

describe('moveTier', () => {
  it('clamps at +3 and -3', () => {
    const s = baseState(1)
    expect(moveTier(s, PATRON_A_ID, 10)).toBe(3)
    expect(moveTier(s, PATRON_A_ID, -10)).toBe(-3)
    expect(figure(s, PATRON_A_ID).tier).toBe(-3)
  })

  it('clears strained on a positive move only', () => {
    const s = baseState(1)
    const f = figure(s, PATRON_A_ID)
    f.strained = true
    moveTier(s, PATRON_A_ID, -1)
    expect(f.strained).toBe(true)
    moveTier(s, PATRON_A_ID, 1)
    expect(f.strained).toBe(false)
  })
})

describe('gainRenown', () => {
  it('raises expectation by a share of each gain', () => {
    const s = baseState(1)
    gainRenown(s, 10)
    expect(s.renown).toBe(10)
    expect(s.expectation).toBeCloseTo(10 * EXPECT_SHARE)
  })

  it('never drops renown below zero and leaves expectation on a loss', () => {
    const s = baseState(1)
    gainRenown(s, 4)
    const expected = s.expectation
    gainRenown(s, -30)
    expect(s.renown).toBe(0)
    expect(s.expectation).toBe(expected)
  })
})

describe('freeDragons', () => {
  it('excludes dragons that are away or mending', () => {
    const s = baseState(1)
    s.turn = 5
    s.dragons.push(
      mkDragon('home'),
      mkDragon('away', { awayUntil: 7 }),
      mkDragon('back', { awayUntil: 5 }),
      mkDragon('mending', { mendingUntil: 6 }),
    )
    expect(freeDragons(s).map((d) => d.id)).toEqual(['home', 'back'])
  })
})

describe('checkEnding', () => {
  const withDragon = (): GameState => {
    const s = baseState(1)
    s.turn = RELIEF_FROM
    s.dragons.push(mkDragon('d1'))
    return s
  }

  it('does nothing while renown holds above expectation', () => {
    const s = withDragon()
    checkEnding(s)
    expect(s.ending).toBeNull()
    expect(s.phase).toBe('event')
    expect(s.underFor).toBe(0)
  })

  it('promotes at the goal', () => {
    const s = withDragon()
    s.renown = RENOWN_GOAL
    checkEnding(s)
    expect(s.ending).toBe('promoted')
    expect(s.phase).toBe('ended')
  })

  it('relieves after UNDER_LIMIT boundaries under expectation', () => {
    const s = withDragon()
    s.renown = 5
    s.expectation = 10
    for (let i = 1; i < UNDER_LIMIT; i++) {
      checkEnding(s)
      expect(s.ending).toBeNull()
      expect(s.underFor).toBe(i)
    }
    checkEnding(s)
    expect(s.ending).toBe('relieved')
    expect(s.phase).toBe('ended')
  })

  it('never names an expectation the renown already met when relieving', () => {
    const s = withDragon()
    s.renown = 11
    s.expectation = 11.2
    s.underFor = UNDER_LIMIT - 1
    checkEnding(s)
    expect(s.ending).toBe('relieved')
    expect(s.epilogue[0]).toContain('Your renown stood at 11 when 12 was expected')
  })

  it('never counts a turn under expectation before RELIEF_FROM', () => {
    const s = withDragon()
    s.turn = RELIEF_FROM - 1
    s.renown = 0
    s.expectation = 10
    checkEnding(s)
    expect(s.underFor).toBe(0)
    s.turn = RELIEF_FROM
    checkEnding(s)
    expect(s.underFor).toBe(1)
  })

  it('resets the count when renown catches up', () => {
    const s = withDragon()
    s.renown = 5
    s.expectation = 10
    checkEnding(s)
    s.renown = 10
    checkEnding(s)
    expect(s.underFor).toBe(0)
  })

  it('loses the wing only once the first list has passed', () => {
    const s = baseState(1)
    checkEnding(s)
    expect(s.ending).toBeNull()
    s.nextList.number = 2
    checkEnding(s)
    expect(s.ending).toBe('wing-lost')
  })

  it('leaves a finished game alone', () => {
    const s = withDragon()
    s.renown = RENOWN_GOAL
    checkEnding(s)
    s.renown = 0
    checkEnding(s)
    expect(s.ending).toBe('promoted')
  })
})
