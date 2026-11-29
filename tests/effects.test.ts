import { beforeEach, describe, expect, it } from 'vitest'
import { EXPECT_SHARE } from '../src/game/balance'
import { PATRON_A_ID } from '../src/game/content/cast'
import { applyEffects, fill, previewEffects } from '../src/game/effects'
import { baseState, dragon, figure, officer } from '../src/game/state'
import type { Effect, GameState } from '../src/game/types'

let s: GameState

beforeEach(() => {
  s = baseState(1)
  s.turn = 4
  s.dragons.push({
    id: 'd1',
    name: 'Argent',
    breed: 'winchester',
    captainId: 'reeve',
    temper: 'proud',
    awayUntil: null,
    mendingUntil: null,
  })
})

const apply = (e: Effect, slots = {}) => {
  const changes = applyEffects(s, [e], slots)
  expect(changes).toHaveLength(1)
  return changes[0]
}

describe('applyEffects', () => {
  it('tier moves a figure and says from and to', () => {
    const c = apply({ t: 'tier', figure: PATRON_A_ID, by: 1 })
    expect(figure(s, PATRON_A_ID).tier).toBe(2)
    expect(c).toEqual({ label: 'Lord Barham', detail: '+1 → +2', tone: 'good' })
  })

  it('tier going down is bad and resolves slot names first', () => {
    const c = apply({ t: 'tier', figure: 'host', by: -2 }, { host: PATRON_A_ID })
    expect(figure(s, PATRON_A_ID).tier).toBe(-1)
    expect(c).toMatchObject({ detail: '+1 → -1', tone: 'bad' })
  })

  it('serve clears strained', () => {
    figure(s, PATRON_A_ID).strained = true
    const c = apply({ t: 'serve', figure: PATRON_A_ID })
    expect(figure(s, PATRON_A_ID).strained).toBe(false)
    expect(c.tone).toBe('good')
  })

  it('renown gains and raises expectation', () => {
    const c = apply({ t: 'renown', by: 3 })
    expect(s.renown).toBe(3)
    expect(s.expectation).toBeCloseTo(3 * EXPECT_SHARE)
    expect(c).toEqual({ label: 'Renown', detail: '+3', tone: 'good' })
  })

  it('renown loss floors at zero and reports what was actually lost', () => {
    s.renown = 2
    const c = apply({ t: 'renown', by: -5 })
    expect(s.renown).toBe(0)
    expect(c).toEqual({ label: 'Renown', detail: '-2', tone: 'bad' })
  })

  it('reports no row for a renown or coin change that moves nothing', () => {
    expect(applyEffects(s, [{ t: 'renown', by: -3 }, { t: 'coin', by: -2 }, { t: 'renown', by: 0 }], {})).toEqual([])
  })

  it('coin changes and floors at zero', () => {
    expect(apply({ t: 'coin', by: 10 })).toEqual({ label: 'Coin', detail: '+10', tone: 'good' })
    expect(s.coin).toBe(10)
    apply({ t: 'coin', by: -50 })
    expect(s.coin).toBe(0)
  })

  it('record adds a point and an optional deed', () => {
    const c = apply({ t: 'record', officer: 'reeve', by: 2, deed: 'Held the pass' })
    expect(officer(s, 'reeve').record).toBe(2)
    expect(officer(s, 'reeve').deeds).toEqual(['Held the pass'])
    expect(c.label).toBe('Tom Reeve')
  })

  it('loyalty moves', () => {
    const c = apply({ t: 'loyalty', officer: 'reeve', by: -1 })
    expect(officer(s, 'reeve').loyalty).toBe(-1)
    expect(c.tone).toBe('bad')
  })

  it('join adds a serving officer', () => {
    const c = apply({
      t: 'join',
      officer: {
        id: 'newt',
        name: 'Ned Newt',
        rank: 'ensign',
        gender: 'm',
        skill: 1,
        record: 0,
        loyalty: 0,
        kinOf: null,
      },
    })
    expect(officer(s, 'newt')).toMatchObject({ status: 'serving', heldForDragonId: null, deeds: [] })
    expect(c.label).toBe('Ned Newt')
  })

  it('leave marks an officer gone and ends any hold', () => {
    officer(s, 'pell').heldForDragonId = 'd1'
    const c = apply({ t: 'leave', officer: 'pell' })
    expect(officer(s, 'pell').status).toBe('gone')
    expect(officer(s, 'pell').heldForDragonId).toBeNull()
    expect(c.tone).toBe('bad')
  })

  it('hold and release toggle heldForDragonId', () => {
    const held = apply({ t: 'hold', officer: 'pell', dragon: 'd1' })
    expect(officer(s, 'pell').heldForDragonId).toBe('d1')
    expect(held.detail).toContain('Argent')
    apply({ t: 'release', officer: 'pell' })
    expect(officer(s, 'pell').heldForDragonId).toBeNull()
  })

  it('mend sets mendingUntil from the current turn', () => {
    const c = apply({ t: 'mend', dragon: 'd1', turns: 3 })
    expect(dragon(s, 'd1').mendingUntil).toBe(7)
    expect(c.label).toBe('Argent')
  })

  it('queue schedules an event with the slots and shows nothing', () => {
    expect(applyEffects(s, [{ t: 'queue', event: 'thanks', inTurns: 2 }], { host: PATRON_A_ID })).toEqual([])
    expect(s.queue).toEqual([{ event: 'thanks', onTurn: 6, slots: { host: PATRON_A_ID } }])
  })

  it('flag sets a value and shows nothing', () => {
    expect(applyEffects(s, [{ t: 'flag', key: 'owes', value: 2 }], {})).toEqual([])
    expect(s.flags.owes).toBe(2)
  })

  it('listEdge adjusts the edge', () => {
    const c = apply({ t: 'listEdge', by: 1 })
    expect(s.listEdge).toBe(1)
    expect(c).toMatchObject({ label: 'The next list', tone: 'good' })
  })

  it('returns one change per effect, in order', () => {
    const changes = applyEffects(
      s,
      [{ t: 'renown', by: 1 }, { t: 'coin', by: 2 }],
      {},
    )
    expect(changes.map((c) => c.label)).toEqual(['Renown', 'Coin'])
  })

  it('throws on an unknown figure', () => {
    expect(() => applyEffects(s, [{ t: 'tier', figure: 'nobody', by: 1 }], {})).toThrow()
  })
})

describe('previewEffects', () => {
  const effects: Effect[] = [
    { t: 'tier', figure: PATRON_A_ID, by: 1 },
    { t: 'tier', figure: 'wexford', by: -1, hidden: true },
    { t: 'renown', by: 3 },
  ]

  it('omits hidden effects and describes the rest', () => {
    expect(previewEffects(s, effects, {})).toEqual([
      { label: 'Lord Barham', detail: '+1 → +2', tone: 'good' },
      { label: 'Renown', detail: '+3', tone: 'good' },
    ])
  })

  it('does not mutate the state', () => {
    const before = JSON.stringify(s)
    previewEffects(s, effects, {})
    expect(JSON.stringify(s)).toBe(before)
  })
})

describe('fill', () => {
  it('resolves names and titles from slots', () => {
    const text = fill('{a} of {a.title}, with {b} and {d}', { a: PATRON_A_ID, b: 'reeve', d: 'd1' }, s)
    expect(text).toBe('Lord Barham of Viscount and friend of the Corps, with Tom Reeve and Argent')
  })

  it('leaves unknown slots visible', () => {
    expect(fill('{zz} arrives', {}, s)).toBe('{zz} arrives')
  })
})
