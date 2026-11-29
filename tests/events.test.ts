import { beforeAll, describe, expect, it } from 'vitest'
import { EVENT_GAP, ORDER_SHARE } from '../src/game/balance'
import { PATRON_A_ID, PATRON_B_ID } from '../src/game/content/cast'
import {
  EVENTS,
  OPENING_ID,
  QUIET_ID,
  choose,
  currentView,
  eligibleEvents,
  instantiate,
  pickNext,
} from '../src/game/events'
import { ORDERS } from '../src/game/orders'
import { next } from '../src/game/rng'
import { baseState, figure } from '../src/game/state'
import { newMission } from '../src/game/turn'
import type { EventTemplate, GameState } from '../src/game/types'

const event = (id: string, over: Partial<EventTemplate> = {}): EventTemplate => ({
  id,
  category: 'society',
  title: 'A dinner at {host}’s',
  body: '{host} has asked you to dine.',
  cast: () => ({ host: PATRON_A_ID }),
  options: [
    {
      id: 'lavish',
      label: 'Bring a gift',
      needs: { coin: 20 },
      effects: [{ t: 'coin', by: -20 }, { t: 'tier', figure: 'host', by: 1 }],
      result: '{host} is delighted.',
    },
    {
      id: 'plain',
      label: 'Go as you are',
      effects: [
        { t: 'renown', by: 1 },
        { t: 'tier', figure: PATRON_B_ID, by: -1, hidden: true },
      ],
      result: '{host} is civil.',
    },
  ],
  ...over,
})

beforeAll(() => {
  EVENTS['t-dinner'] = event('t-dinner')
  EVENTS['t-once'] = event('t-once', { once: true })
  EVENTS['t-never'] = event('t-never', { when: () => false })
  EVENTS['t-uncast'] = event('t-uncast', { cast: () => null })
  EVENTS['t-ghost'] = event('t-ghost', {
    when: () => false,
    options: [
      { id: 'ghost', label: 'Promote a ghost', effects: [{ t: 'record', officer: 'nobody', by: 1 }], result: '' },
      { id: 'plain', label: 'Do nothing', effects: [], result: '' },
    ],
  })
  EVENTS['t-fn'] = event('t-fn', {
    when: () => false,
    options: [
      {
        id: 'roll',
        label: 'Trust to luck',
        effects: (s) => {
          s.coin += 99
          return [{ t: 'renown', by: next(s) < 2 ? 1 : 0 }]
        },
        result: '',
      },
      { id: 'plain', label: 'Do nothing', effects: [], result: '' },
    ],
  })
})

function at(templateId: string): GameState {
  const s = baseState(3)
  s.turn = 20
  instantiate(s, templateId)
  return s
}

describe('currentView and choose', () => {
  it('fills text and marks an option unavailable with its reason', () => {
    const v = currentView(at('t-dinner'))!
    expect(v.title).toBe('A dinner at Lord Barham’s')
    expect(v.category).toBe(EVENTS['t-dinner'].category)
    expect(v.body).toBe('Lord Barham has asked you to dine.')
    expect(v.options[0]).toMatchObject({ id: 'lavish', available: false })
    expect(v.options[0].reason).toMatch(/20/)
    expect(v.options[1]).toMatchObject({ id: 'plain', available: true, reason: null })
  })

  it('refuses an unavailable option', () => {
    const s = at('t-dinner')
    expect(() => choose(s, 'lavish')).toThrow()
    expect(() => choose(s, 'nonsense')).toThrow()
    expect(s.phase).toBe('event')
  })

  it('previews visible changes and hides hidden ones until chosen', () => {
    const s = at('t-dinner')
    s.coin = 30
    const v = currentView(s)!
    expect(v.options[0]).toMatchObject({ available: true, reason: null })
    expect(v.options[1].changes).toEqual([{ label: 'Renown', detail: '+1', tone: 'good' }])
    choose(s, 'plain')
    expect(s.phase).toBe('result')
    expect(s.current).toBeNull()
    expect(s.result).toEqual({
      title: 'A dinner at Lord Barham’s',
      text: 'Lord Barham is civil.',
      changes: [
        { label: 'Renown', detail: '+1', tone: 'good' },
        { label: 'Lady Ashcombe', detail: '0 → -1', tone: 'bad' },
      ],
    })
    expect(figure(s, PATRON_B_ID).tier).toBe(-1)
  })

  it('marks an option whose effects cannot apply unavailable without throwing', () => {
    const s = at('t-ghost')
    const v = currentView(s)!
    expect(v.options[0]).toMatchObject({ available: false, reason: 'Not possible now', changes: [] })
    expect(v.options[1].available).toBe(true)
    expect(() => choose(s, 'ghost')).toThrow()
  })

  it('lets a real fault in an option preview surface instead of hiding it', () => {
    EVENTS['t-broken'] = event('t-broken', {
      when: () => false,
      options: [
        {
          id: 'broken',
          label: 'Broken',
          effects: () => {
            throw new TypeError('a bug')
          },
          result: '',
        },
        { id: 'plain', label: 'Do nothing', effects: [], result: '' },
      ],
    })
    expect(() => currentView(at('t-broken'))).toThrow('a bug')
  })

  it('still previews an option that is unavailable only for its needs', () => {
    const s = at('t-dinner')
    const before = JSON.stringify(s)
    expect(currentView(s)!.options[0]).toMatchObject({
      available: false,
      changes: [
        { label: 'Coin', detail: '-20', tone: 'bad' },
        { label: 'Lord Barham', detail: '+1 → +2', tone: 'good' },
      ],
    })
    expect(JSON.stringify(s)).toBe(before)
  })

  it('says what an option costs and what kind of need shuts it', () => {
    EVENTS['t-locks'] = event('t-locks', {
      when: () => false,
      options: [
        { id: 'pay', label: 'Pay', needs: { coin: 20 }, effects: [{ t: 'coin', by: -20 }], result: '' },
        {
          id: 'lean',
          label: 'Lean',
          needs: { tierAtLeast: { figure: 'host', tier: 3 } },
          effects: [{ t: 'tier', figure: 'host', by: -1 }],
          result: '',
        },
        { id: 'fly', label: 'Fly', needs: { freeDragon: true }, effects: [], result: '' },
        { id: 'plain', label: 'Do nothing', effects: [], result: '' },
      ],
    })
    const s = at('t-locks')
    expect(currentView(s)!.options.map((o) => [o.price, o.lock])).toEqual([
      [20, 'coin'],
      [null, 'standing'],
      [null, 'dragon'],
      [null, null],
    ])
    s.coin = 20
    expect(currentView(s)!.options[0]).toMatchObject({ price: 20, lock: null, available: true })
    expect(currentView(at('t-ghost'))!.options[0].lock).toBe('other')
  })

  it('never lets function-form effects touch the state while rendering', () => {
    const s = at('t-fn')
    const before = JSON.stringify(s)
    currentView(s)
    currentView(s)
    expect(JSON.stringify(s)).toBe(before)
    expect(currentView(s)!.options[0].changes).toEqual([{ label: 'Renown', detail: '+1', tone: 'good' }])
    choose(s, 'roll')
    expect(s.coin).toBe(0)
    expect(s.renown).toBe(1)
  })

  it('shows no view when an order or nothing is current', () => {
    const s = baseState(1)
    expect(currentView(s)).toBeNull()
    s.current = { kind: 'putForward' }
    expect(currentView(s)).toBeNull()
  })
})

describe('eligibleEvents', () => {
  it('never offers a once event twice', () => {
    const s = baseState(1)
    s.turn = 20
    expect(eligibleEvents(s)).toContain('t-once')
    instantiate(s, 't-once')
    s.turn = 200
    expect(eligibleEvents(s)).not.toContain('t-once')
  })

  it('does not repeat a template within the gap', () => {
    const s = baseState(1)
    s.turn = 20
    instantiate(s, 't-dinner')
    s.turn = 20 + EVENT_GAP - 1
    expect(eligibleEvents(s)).not.toContain('t-dinner')
    s.turn = 20 + EVENT_GAP
    expect(eligibleEvents(s)).toContain('t-dinner')
  })

  it('respects when, and leaves out the opening and the quiet turn', () => {
    const ids = eligibleEvents(baseState(1))
    expect(ids).not.toContain('t-never')
    expect(ids).not.toContain(OPENING_ID)
    expect(ids).not.toContain(QUIET_ID)
  })
})

describe('pickNext', () => {
  it('skips a template whose cast finds nobody', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = baseState(seed)
      s.turn = 20
      pickNext(s)
      expect(s.current).not.toBeNull()
      if (s.current?.kind === 'event') expect(s.current.templateId).not.toBe('t-uncast')
    }
  })

  it('falls back to a quiet turn when nothing at all is eligible', () => {
    const s = baseState(1)
    s.turn = 20
    for (const id of Object.keys(EVENTS)) s.seen[id] = 20
    for (const id of Object.keys(ORDERS)) {
      s.active.push({ templateId: id, askerId: null, dragonIds: [], riderId: null, returnsOn: 99 })
    }
    pickNext(s)
    expect(s.current).toMatchObject({ kind: 'event', templateId: QUIET_ID })
    const v = currentView(s)!
    expect(v.options).toHaveLength(2)
    expect(v.options.some((o) => o.available)).toBe(true)
  })

  it('falls back to an order when no event is eligible', () => {
    const s = baseState(1)
    s.turn = 20
    s.dragons.push({ id: 'd1', name: 'd1', breed: 'winchester', captainId: 'edmund', temper: 'proud', awayUntil: null, mendingUntil: null })
    for (const id of Object.keys(EVENTS)) s.seen[id] = 20
    pickNext(s)
    expect(s.current?.kind).toBe('order')
  })

  it('falls back to a quiet week when no event is eligible and no dragon is free', () => {
    const s = baseState(1)
    s.turn = 20
    for (const id of Object.keys(EVENTS)) s.seen[id] = 20
    pickNext(s)
    expect(s.current).toMatchObject({ kind: 'event', templateId: QUIET_ID })
  })
})

describe('pickNext and free dragons', () => {
  const winchester = (id: string, awayUntil: number | null) => ({
    id,
    name: id,
    breed: 'winchester' as const,
    captainId: 'edmund',
    temper: 'proud',
    awayUntil,
    mendingUntil: null,
  })
  const share = (dragons: ReturnType<typeof winchester>[], test: (s: GameState) => boolean) => {
    let hits = 0
    for (let seed = 1; seed <= 600; seed++) {
      const s = baseState(seed)
      s.turn = 20
      s.seen['order:earlier'] = 19
      s.dragons = dragons.map((d) => ({ ...d }))
      pickNext(s)
      if (test(s)) hits++
    }
    return hits / 600
  }
  const isOrder = (s: GameState) => s.current?.kind === 'order'

  it('never offers an order while no dragon is free', () => {
    expect(share([winchester('d1', 30)], isOrder)).toBe(0)
    expect(Math.abs(share([winchester('d1', null)], isOrder) - ORDER_SHARE)).toBeLessThan(0.08)
  })

  it('never offers an order for more dragons than are free', () => {
    const pairOffered = (s: GameState) => s.current?.kind === 'order' && ORDERS[s.current.templateId].dragons === 2
    expect(share([winchester('d1', null), winchester('d2', 30)], pairOffered)).toBe(0)
  })
})

describe('the sponsorship', () => {
  const tiers = (s: GameState) => [figure(s, PATRON_A_ID), figure(s, PATRON_B_ID)]

  it('opens the mission', () => {
    const s = newMission(1)
    expect(s.current).toMatchObject({ kind: 'event', templateId: OPENING_ID })
    expect(s.phase).toBe('event')
    expect(currentView(s)!.options.map((o) => o.id)).toEqual(['edmund', 'harriet', 'reeve'])
    expect(currentView(s)!.options.every((o) => o.available)).toBe(true)
  })

  it('kin of patron A keeps A at +1', () => {
    const s = newMission(1)
    choose(s, 'edmund')
    const [a, b] = tiers(s)
    expect([a.tier, a.strained, b.tier]).toEqual([1, false, 0])
    expect(s.candidateId).toBe('edmund')
  })

  it('kin of patron B lifts B to +1 and drops A to 0', () => {
    const s = newMission(1)
    choose(s, 'harriet')
    const [a, b] = tiers(s)
    expect([a.tier, b.tier]).toEqual([0, 1])
    expect(s.candidateId).toBe('harriet')
  })

  it('the nobody strains A and sets B against you', () => {
    const s = newMission(1)
    const preview = currentView(s)!.options.find((o) => o.id === 'reeve')!.changes
    expect(preview.map((c) => c.label)).toEqual(['Lady Ashcombe', 'Tom Reeve', 'Lord Barham'])
    choose(s, 'reeve')
    const [a, b] = tiers(s)
    expect([a.tier, a.strained, b.tier]).toEqual([1, true, -1])
    expect(s.candidateId).toBe('reeve')
    expect(s.result?.changes.map((c) => c.label)).toEqual(preview.map((c) => c.label))
  })

  it('always leaves exactly one figure at +1', () => {
    for (const id of ['edmund', 'harriet', 'reeve']) {
      const s = newMission(1)
      choose(s, id)
      expect(s.figures.filter((f) => f.tier === 1)).toHaveLength(1)
    }
  })
})
