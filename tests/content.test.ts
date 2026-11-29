import { describe, expect, it } from 'vitest'
import { NO_MORE_LISTS, RENOWN_GOAL } from '../src/game/balance'
import { FIGURES } from '../src/game/content/cast'
import { ALL_EVENTS } from '../src/game/content/events'
import { ALL_ORDERS } from '../src/game/content/orders'
import { EVENTS, choose, currentView, eligibleEvents, instantiate, present } from '../src/game/events'
import { LAST_ERRAND, stoodKey } from '../src/game/flags'
import {
  callPreview,
  giftPreview,
  holdPreview,
  listAdvance,
  listCall,
  listClaim,
  listGift,
  listHold,
  listSpeak,
  listStanding,
  speakPreview,
} from '../src/game/list'
import { ORDERS, acceptOrder, declineOrder, orderView } from '../src/game/orders'
import { baseState, eligibleCandidates, officer } from '../src/game/state'
import { continueTurn, newMission, putForward } from '../src/game/turn'
import type { Breed, Effect, EventTemplate, GameState, Slots, Tier } from '../src/game/types'

type Variant = 'mid' | 'friends' | 'foes' | 'lean' | 'extremes'
const VARIANTS: Variant[] = ['mid', 'friends', 'foes', 'lean', 'extremes']
const EXTREMES: Record<string, Tier> = {
  barham: 3,
  ashcombe: 3,
  harcourt: 2,
  wexford: 3,
  fane: -3,
  pike: -3,
  wetherby: 1,
  cray: -2,
}
const DECK = ALL_EVENTS.filter((e) => e.category !== 'opening' && e.category !== 'consequence')
const CONSEQUENCES = ALL_EVENTS.filter((e) => e.category === 'consequence')

function fixture(seed: number, variant: Variant): GameState {
  const s = baseState(seed)
  s.turn = 16
  s.renown = 22
  s.expectation = 12
  s.coin = variant === 'lean' ? 0 : 60
  s.nextList = { onTurn: 19, number: 3, eggs: ['greyCopper', 'greyling', 'winchester'] }
  const captain = (id: string, n: number, breed: Breed, name: string) => {
    officer(s, id).rank = 'captain'
    s.dragons.push({ id: `dragon-${n}`, name, breed, captainId: id, temper: 'proud', awayUntil: null, mendingUntil: null })
  }
  if (variant === 'lean') {
    captain('harriet', 1, 'winchester', 'Alacritas')
    officer(s, 'marsh').loyalty = -2
    officer(s, 'reeve').record = 2
  } else {
    captain('reeve', 1, 'winchester', 'Alacritas')
    captain('edmund', 2, 'greyCopper', 'Pertinax')
    officer(s, 'pell').heldForDragonId = 'dragon-1'
    officer(s, 'harriet').record = 2
    officer(s, 'marsh').record = 2
  }
  s.officers.push(
    { ...structuredClone(officer(s, 'pell')), id: 'junior-2-1', name: 'Ned Furlong', heldForDragonId: null },
    { ...structuredClone(officer(s, 'pell')), id: 'ghost', name: 'Will Ferris', status: 'dead', heldForDragonId: null },
  )
  const tiers: Record<Variant, Tier | null> = { mid: null, friends: 2, foes: -2, lean: 0, extremes: null }
  for (const f of s.figures) {
    const t = tiers[variant]
    if (variant === 'extremes') f.tier = EXTREMES[f.id]
    else if (t !== null) f.tier = t
    else if (f.id !== 'fane') f.tier = 1
  }
  if (variant === 'extremes') s.expectation = 20
  return s
}

const SLOT = /\{(\w+)(?:\.title)?\}/g

function textsOf(e: EventTemplate): string[] {
  return [e.title, e.body, ...e.options.flatMap((o) => [o.label, o.result])]
}

function resolved(s: GameState, e: EventTemplate, slots: Slots): Effect[][] {
  return e.options.map((o) => (typeof o.effects === 'function' ? o.effects(structuredClone(s), slots) : o.effects))
}

function resolvedSomewhere(e: EventTemplate): Effect[][] | null {
  for (const variant of ['lean', 'mid', 'friends', 'foes', 'extremes'] as Variant[]) {
    const s = fixture(1, variant)
    const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
    if (slots) return resolved(s, e, slots)
  }
  return null
}

const exercised = new Set<string>()

function ledger(effects: Effect[], s?: GameState, slots: Slots = {}): Record<string, number> {
  const v: Record<string, number> = {}
  const add = (key: string, n: number) => (v[key] = (v[key] ?? 0) + n)
  const tiers = new Map(s?.figures.map((f) => [f.id, f.tier as number]))
  const moved = (figure: string, by: number) => {
    const id = slots[figure] ?? figure
    const from = tiers.get(id)
    if (from === undefined) return by
    const to = Math.max(-3, Math.min(3, from + by))
    tiers.set(id, to)
    return to === from ? 0 : by
  }
  for (const e of effects) {
    if (e.t === 'tier') add(`tier:${e.figure}`, moved(e.figure, e.by))
    else if (e.t === 'renown') add('renown', e.by)
    else if (e.t === 'coin') add('coin', e.by)
    else if (e.t === 'record') add(`record:${e.officer}`, e.by)
    else if (e.t === 'loyalty') add(`loyalty:${e.officer}`, e.by)
    else if (e.t === 'listEdge') add('edge', e.by)
    else if (e.t === 'mend' || e.t === 'away') add(`fit:${e.dragon}`, -e.turns)
    else if (e.t === 'join') add(`crew:${e.officer.id}`, 1)
    else if (e.t === 'leave') add(`crew:${e.officer}`, -1)
    else if (e.t === 'hold') (add('insured', 1), add(`career:${e.officer}`, -1))
    else if (e.t === 'release') (add('insured', -1), add(`career:${e.officer}`, 1))
    else if (e.t === 'queue') add(`owed:${e.event}`, -1)
    else if (e.t === 'flag' && e.value > 0 && /^(promised:|safe:|lent:|pledge$)/.test(e.key)) add(`bound:${e.key}`, -1)
  }
  return v
}

function beats(a: Effect[], b: Effect[], s?: GameState, slots: Slots = {}): boolean {
  const x = ledger(a, s, slots)
  const y = ledger(b, s, slots)
  const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])]
  return keys.every((k) => (x[k] ?? 0) >= (y[k] ?? 0)) && keys.some((k) => (x[k] ?? 0) > (y[k] ?? 0))
}

// Help from a friend at +2 or +3 may be a pure gain: these are the only options allowed to beat another outright.
const GIFTS_AT_PLUS_TWO = new Set([
  'whisper-at-the-admiralty/friend',
  'spite/friend',
  'friend-indeed/money',
  'friend-indeed/word',
  'friend-indeed/officer',
  'berkeley-square/officer',
  'berkeley-square/introduce',
  'berkeley-square/list',
  'returns/grace',
  'wexford-terms/friendship',
  'olive-branch/lean',
])

function open(s: GameState, o: EventTemplate['options'][number], slots: Slots): boolean {
  const need = o.needs?.tierAtLeast
  if (!need) return true
  const f = s.figures.find((x) => x.id === (slots[need.figure] ?? need.figure))
  return !f || f.tier >= need.tier
}

function dominations(s: GameState, e: EventTemplate, slots: Slots): string[] {
  const effects = resolved(s, e, slots)
  const found: string[] = []
  e.options.forEach((a, i) =>
    e.options.forEach((b, j) => {
      if (i !== j && open(s, a, slots) && !GIFTS_AT_PLUS_TWO.has(`${e.id}/${a.id}`) && beats(effects[i], effects[j], s, slots)) {
        found.push(`${e.id}: ${a.id} beats ${b.id}`)
      }
    }),
  )
  return found
}

const CHEAP = 15

function price(effects: Effect[], s?: GameState, slots: Slots = {}): string[] {
  return Object.entries(ledger(effects, s, slots))
    .filter(([, n]) => n < 0)
    .map(([key]) => key)
}

function coinDodges(s: GameState, e: EventTemplate, slots: Slots): string[] {
  const effects = resolved(s, e, slots)
  const paysOtherwise = (i: number) =>
    !GIFTS_AT_PLUS_TWO.has(`${e.id}/${e.options[i].id}`) && price(effects[i], s, slots).some((key) => key !== 'coin')
  return e.options.flatMap((o, i) => {
    const paid = price(effects[i], s, slots)
    const cheap = paid.length === 1 && paid[0] === 'coin' && ledger(effects[i], s, slots).coin >= -CHEAP
    const others = e.options.map((_, j) => j).filter((j) => j !== i)
    return cheap && others.some(paysOtherwise) ? [`${e.id}/${o.id}`] : []
  })
}

function unfelt(e: EventTemplate, effects: Effect[][]): string[] {
  return e.options.flatMap((o, i) =>
    effects[i].flatMap((x) => {
      const slighted =
        (x.t === 'tier' && x.by < 0 && x.figure) || (x.t === 'loyalty' && x.by < 0 && x.officer) || null
      return slighted && !o.result.includes(`{${slighted}}`) ? [`${e.id}/${o.id}: {${slighted}}`] : []
    }),
  )
}

function staging(e: EventTemplate): { s: GameState; slots: Slots }[] {
  return VARIANTS.map((v) => fixture(1, v))
    .filter((s) => e.category === 'consequence' || (e.when?.(s) ?? true))
    .flatMap((s) => {
      const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
      return slots ? [{ s, slots }] : []
    })
}

function futures(s: GameState): GameState[] {
  const later = structuredClone(s)
  later.turn += 12
  const afterList = structuredClone(later)
  afterList.nextList.number += 1
  const stood = structuredClone(afterList)
  for (const o of stood.officers) {
    stood.flags[stoodKey(s.nextList.number, o.id)] = 1
  }
  const errand = structuredClone(later)
  const privateOrder = ALL_ORDERS.find((o) => o.asker === 'patron')!
  errand.active.push({
    templateId: privateOrder.id,
    askerId: 'harcourt',
    dragonIds: [],
    riderId: null,
    returnsOn: errand.turn + privateOrder.awayTurns,
  })
  errand.flags[LAST_ERRAND] = errand.turn
  const grave = structuredClone(later)
  const graveOrder = ALL_ORDERS.find((o) => o.stakes === 'officer')!
  grave.active.push({ templateId: graveOrder.id, askerId: null, dragonIds: [], riderId: 'harriet', returnsOn: grave.turn + 1 })
  const bereaved = structuredClone(later)
  officer(bereaved, 'harriet').status = 'dead'
  return [later, afterList, stood, errand, grave, bereaved]
}

function playThrough(s: GameState, trail: string[], deep: number): void {
  if (s.current?.kind !== 'event') throw new Error('no event staged')
  const id = s.current.templateId
  const where = [...trail, id].join(' > ')
  const e = EVENTS[id]
  exercised.add(id)
  const view = currentView(s)!
  for (const text of [view.title, view.body, ...view.options.map((o) => o.label)]) {
    expect(text, where).not.toMatch(/[{}]/)
  }
  expect(view.options.some((o) => o.available), `${where}: an option is always open`).toBe(true)
  for (const o of view.options) expect(o.reason, `${where}/${o.id}`).not.toBe('Not possible now')
  const effects = resolved(s, e, s.current.slots).map((x) => JSON.stringify(x))
  expect(new Set(effects).size, `${where}: options differ`).toBe(effects.length)
  expect(dominations(s, e, s.current.slots), where).toEqual([])
  expect(coinDodges(s, e, s.current.slots), where).toEqual([])

  for (const o of view.options.filter((x) => x.available)) {
    const t = structuredClone(s)
    choose(t, o.id)
    expect(t.result!.text, `${where}/${o.id}`).not.toMatch(/[{}]/)
    expect(t.result!.text.length, `${where}/${o.id}`).toBeGreaterThan(20)
    if (trail.length >= 4) continue
    for (const q of t.queue) {
      expect(EVENTS[q.event], `${where}/${o.id} queues ${q.event}`).toBeDefined()
      const u = structuredClone(t)
      u.queue = []
      u.turn = q.onTurn
      present(u, q.event, q.slots)
      playThrough(u, [...trail, id], deep)
    }
    if (deep <= 0) continue
    for (const future of futures(t)) {
      for (const c of CONSEQUENCES) {
        if (trail.includes(c.id) || c.id === id || !(c.when?.(future) ?? false)) continue
        const u = structuredClone(future)
        expect(instantiate(u, c.id), `${where}/${o.id} then ${c.id}`).toBe(true)
        playThrough(u, [...trail, id], deep - 1)
      }
    }
  }
}

describe('the registries', () => {
  it('have unique ids', () => {
    const events = ALL_EVENTS.map((e) => e.id)
    expect(new Set(events).size).toBe(events.length)
    const orders = ALL_ORDERS.map((o) => o.id)
    expect(new Set(orders).size).toBe(orders.length)
    for (const e of ALL_EVENTS) {
      const options = e.options.map((o) => o.id)
      expect(new Set(options).size, e.id).toBe(options.length)
    }
  })

  it('give every event at least two options that cost different things', () => {
    for (const e of ALL_EVENTS) {
      expect(e.options.length, e.id).toBeGreaterThanOrEqual(2)
      if (e.category === 'opening') continue
      const effects = (resolvedSomewhere(e) ?? []).map((x) => JSON.stringify(x))
      expect(new Set(effects).size, e.id).toBe(effects.length)
    }
  })

  it('queue only registered events', () => {
    for (const e of ALL_EVENTS) {
      for (const x of (resolvedSomewhere(e) ?? []).flat()) {
        if (x.t === 'queue') expect(EVENTS[x.event], `${e.id} queues ${x.event}`).toBeDefined()
      }
    }
  })

  it('keep consequences out of the deck unless their own condition holds', () => {
    const fresh = fixture(1, 'mid')
    for (const c of CONSEQUENCES) expect(c.when?.(fresh) ?? true, c.id).toBe(false)
  })

  it('meet the minimum counts', () => {
    const count = (c: EventTemplate['category']) => ALL_EVENTS.filter((e) => e.category === c).length
    expect(count('society')).toBeGreaterThanOrEqual(14)
    expect(count('favour')).toBeGreaterThanOrEqual(14)
    expect(count('covert')).toBeGreaterThanOrEqual(14)
    expect(count('consequence')).toBeGreaterThanOrEqual(6)
    expect(ALL_ORDERS.length).toBeGreaterThanOrEqual(16)
  })

  it('use the standing scale', () => {
    const gated = ALL_EVENTS.filter((e) => e.options.some((o) => o.needs?.tierAtLeast))
    expect(gated.length).toBeGreaterThanOrEqual(6)
    const onlyFor = (variant: Variant) => {
      const here = new Set(eligibleEvents(fixture(1, variant)))
      const elsewhere = new Set(eligibleEvents(fixture(1, 'lean')))
      return [...here].filter((id) => !elsewhere.has(id) && !new Set(eligibleEvents(fixture(1, 'mid'))).has(id))
    }
    expect(onlyFor('friends').length).toBeGreaterThanOrEqual(3)
    expect(onlyFor('foes').length).toBeGreaterThanOrEqual(5)
    expect(onlyFor('extremes')).toEqual(expect.arrayContaining(['spite', 'name-it', 'no-matter-what']))
  })

  it('give every patron an earned and costly step from +2 to +3', () => {
    const s = fixture(1, 'friends')
    for (const patron of FIGURES.filter((f) => f.role === 'patron')) {
      const paths = ALL_EVENTS.filter((e) => e.category !== 'opening' && (e.when?.(s) ?? true)).filter((e) => {
        const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
        if (!slots) return false
        return resolved(s, e, slots).some(
          (effects) =>
            effects.some((x) => x.t === 'tier' && x.by > 0 && (slots[x.figure] ?? x.figure) === patron.id) &&
            price(effects).length > 0,
        )
      })
      expect(paths.length, patron.id).toBeGreaterThanOrEqual(1)
    }
  })

  it('let a figure at +3 or -3 be seen to act', () => {
    const s = fixture(1, 'extremes')
    const calm = fixture(1, 'lean')
    for (const id of ['spite', 'name-it', 'no-matter-what']) {
      expect(EVENTS[id].when!(s), id).toBe(true)
      expect(EVENTS[id].when!(calm), id).toBe(false)
      expect(EVENTS[id].options.length, id).toBeGreaterThanOrEqual(2)
    }
  })

  it('move two figures opposite ways somewhere in society', () => {
    const clashes = ALL_EVENTS.filter(
      (e) =>
        e.category === 'society' &&
        (resolvedSomewhere(e) ?? []).some((effects) => {
          const moves = effects.filter((x) => x.t === 'tier')
          return moves.some((x) => x.by > 0) && moves.some((x) => x.by < 0)
        }),
    )
    expect(clashes.length).toBeGreaterThanOrEqual(4)
  })
})

describe('the orders', () => {
  it('span the four difficulties with graduated stakes', () => {
    for (const d of [1, 2, 3, 4]) expect(ALL_ORDERS.some((o) => o.difficulty === d), `difficulty ${d}`).toBe(true)
    for (const o of ALL_ORDERS) {
      if (o.stakes === 'dragon') expect(o.difficulty, o.id).toBe(4)
      if (o.stakes === 'officer') expect(o.difficulty, o.id).toBeGreaterThanOrEqual(2)
      if (o.difficulty === 1) expect(o.stakes, o.id).toBe('wounds')
    }
    const wounds = ALL_ORDERS.filter((o) => o.stakes === 'wounds').length
    expect(wounds).toBeGreaterThan(ALL_ORDERS.length / 2)
  })

  it('gate work for a pair or a combat dragon on the wing', () => {
    const single = fixture(1, 'lean')
    for (const o of ALL_ORDERS.filter((x) => x.dragons === 2 || x.minPower >= 2)) {
      expect(o.when, o.id).toBeDefined()
      expect(o.when!(single), o.id).toBe(false)
    }
    const offered = ALL_ORDERS.filter((o) => o.when?.(single) ?? true)
    expect(offered.filter((o) => o.difficulty === 1).length).toBeGreaterThanOrEqual(4)
  })

  it('come about a third from patrons, with several notable', () => {
    const share = ALL_ORDERS.filter((o) => o.asker === 'patron').length / ALL_ORDERS.length
    expect(share).toBeGreaterThanOrEqual(0.25)
    expect(share).toBeLessThanOrEqual(0.45)
    expect(ALL_ORDERS.filter((o) => o.notable).length).toBeGreaterThanOrEqual(5)
  })

  it('use only the slots the engine binds, and no pronoun for a patron who asks', () => {
    for (const o of ALL_ORDERS) {
      for (const m of o.body.matchAll(SLOT)) expect(o.asker === 'patron' && m[1] === 'asker', `${o.id} body`).toBe(true)
      for (const text of [o.success, o.failure]) {
        for (const m of text.matchAll(SLOT)) {
          expect(m[1] === 'dragon' || (o.asker === 'patron' && m[1] === 'asker'), `${o.id}: ${m[0]}`).toBe(true)
        }
      }
      expect(o.title, o.id).not.toMatch(/[{}]/)
      if (o.asker === 'patron') {
        expect([o.body, o.success, o.failure].join(' '), o.id).not.toMatch(/\b(he|she|his|her|him|hers)\b/i)
      }
      if (o.stakes === 'dragon') expect(o.body, o.id).toMatch(/dragon/i)
    }
  })

  it('assume no breed the gating does not guarantee, and announce no fate the rules decide', () => {
    for (const o of ALL_ORDERS) {
      expect(o.body, o.id).not.toMatch(/small and fast|your courier|Winchester|Greyling|Grey Copper|Reaper/)
      expect(o.failure, o.id).not.toMatch(/killed|dead|died|did not come home|is lost/i)
      if (o.stakes === 'dragon') expect(o.failure, o.id).not.toMatch(/\{dragon\} (came|got|limped|is) (home|back)/)
    }
    for (const e of ALL_EVENTS) {
      expect(textsOf(e).join(' '), e.id).not.toMatch(/(your|the covert’s|the) courier\b/)
    }
  })

  it('do not ask twice for a thing that can only happen once', () => {
    for (const id of ['elopement', 'strongbox', 'guest', 'wager', 'prisoner']) {
      const s = fixture(1, 'mid')
      expect(ORDERS[id].when!(s), id).toBe(true)
      s.nextList.onTurn = NO_MORE_LISTS
      s.current = { kind: 'order', templateId: id, askerId: ORDERS[id].asker === 'patron' ? 'harcourt' : null }
      s.phase = 'event'
      acceptOrder(s, [orderView(s)!.freeDragons[0].id], null)
      for (let i = 0; i < 40 && s.active.length > 0; i++) {
        if (s.phase === 'result') continueTurn(s)
        else if (s.phase === 'event' && s.current?.kind === 'event') {
          choose(s, currentView(s)!.options.filter((o) => o.available)[0].id)
        } else if (s.phase === 'event' && s.current?.kind === 'order') declineOrder(s)
        else break
      }
      expect(s.active, id).toHaveLength(0)
      expect(ORDERS[id].when!(s), id).toBe(false)
    }
  })
})

describe('events on a mid-mission covert', () => {
  it('offer no option that is strictly better than another', () => {
    const found: string[] = []
    for (const variant of VARIANTS) {
      const s = fixture(1, variant)
      for (const e of ALL_EVENTS) {
        if (e.category === 'opening') continue
        if (e.category !== 'consequence' && !(e.when?.(s) ?? true)) continue
        const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
        if (slots) found.push(...dominations(s, e, slots))
      }
    }
    expect([...new Set(found)]).toEqual([])
  })

  it('offer no cheap way out in coin where another option costs a person or a name', () => {
    const found = ALL_EVENTS.filter((e) => e.category !== 'opening').flatMap((e) =>
      staging(e).flatMap(({ s, slots }) => coinDodges(s, e, slots)),
    )
    expect([...new Set(found)]).toEqual([])
    const dodge: EventTemplate = {
      id: 'dodge',
      category: 'society',
      title: '',
      body: '',
      options: [
        { id: 'a', label: '', effects: [{ t: 'tier', figure: 'barham', by: -1 }], result: '' },
        { id: 'b', label: '', effects: [{ t: 'loyalty', officer: 'reeve', by: -1 }], result: '' },
        { id: 'pay', label: '', effects: [{ t: 'coin', by: -10 }], result: '' },
      ],
    }
    expect(coinDodges(fixture(1, 'mid'), dodge, {})).toEqual(['dodge/pay'])
  })

  it('say in the result who was slighted, figure or officer', () => {
    const found = ALL_EVENTS.filter((e) => e.category !== 'opening').flatMap((e) =>
      staging(e).flatMap(({ s, slots }) => unfelt(e, resolved(s, e, slots))),
    )
    expect([...new Set(found)]).toEqual([])
  })

  it('promise no absence the rules do not enforce', () => {
    for (const e of ALL_EVENTS) {
      expect(textsOf(e).join(' '), e.id).not.toMatch(/fortnight|month of harness|no flying/)
    }
  })

  it('teach early what loyalty does', () => {
    const s = newMission(1)
    choose(s, 'reeve')
    const lesson = EVENTS['crew-chiefs-word']
    expect(lesson.when!(s)).toBe(false)
    s.dragons.push({ id: 'd', name: 'Alacritas', breed: 'winchester', captainId: 'reeve', temper: 'proud', awayUntil: null, mendingUntil: null })
    officer(s, 'reeve').rank = 'captain'
    s.turn = 5
    expect(lesson.when!(s)).toBe(true)
    expect(lesson.body).toMatch(/transfer/)
    s.turn = 30
    expect(lesson.when!(s)).toBe(false)
    officer(s, 'pell').loyalty = -1
    expect(lesson.when!(s)).toBe(true)
    expect(lesson.cast!(s, (xs) => xs[0])).toEqual({ officer: 'pell' })
  })

  it('bind every slot their text names', () => {
    for (const e of DECK) {
      const named = new Set(textsOf(e).flatMap((t) => [...t.matchAll(SLOT)].map((m) => m[1])))
      const bound = VARIANTS.map((v) => fixture(1, v))
        .filter((s) => e.when?.(s) ?? true)
        .map((s) => e.cast?.(s, (xs) => xs[0]) ?? {})
      expect(bound.length, `${e.id} is staged somewhere`).toBeGreaterThan(0)
      for (const slots of bound) for (const key of named) expect(slots?.[key], `${e.id}: {${key}}`).toBeDefined()
    }
  })

  it('stage every eligible event and survive every option, with what it sets in train', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const variant of VARIANTS) {
        const base = fixture(seed, variant)
        for (const e of DECK) {
          if (!(e.when?.(base) ?? true)) continue
          const s = structuredClone(base)
          expect(instantiate(s, e.id), `${e.id} on ${variant}`).toBe(true)
          playThrough(s, [], seed <= 2 ? 2 : 0)
        }
      }
    }
    for (const e of [...DECK, ...CONSEQUENCES]) expect(exercised.has(e.id), `${e.id} was reached`).toBe(true)
  }, 60_000)

  it('write two to four sentences a card and short labels', () => {
    for (const e of ALL_EVENTS) {
      const sentences = e.body.split(/[.?]['’]?(?:\s|$)/).filter((x) => x.trim().length > 0).length
      expect(sentences, `${e.id} body`).toBeGreaterThanOrEqual(2)
      expect(sentences, `${e.id} body`).toBeLessThanOrEqual(4)
      for (const o of e.options) {
        expect(o.label.length, `${e.id}/${o.id}`).toBeLessThanOrEqual(48)
        expect(o.result, `${e.id}/${o.id}`).not.toMatch(/!/)
      }
      expect(e.body, e.id).not.toMatch(/!/)
    }
  })

  it('name only figures who exist', () => {
    const ids = new Set(FIGURES.map((f) => f.id))
    for (const e of ALL_EVENTS) {
      for (const o of e.options) {
        if (o.needs?.tierAtLeast) {
          const key = o.needs.tierAtLeast.figure
          const named = textsOf(e).some((t) => t.includes(`{${key}}`))
          expect(ids.has(key) || named, `${e.id}/${o.id}`).toBe(true)
        }
      }
    }
  })
})

function lcg(seed: number): () => number {
  let x = seed >>> 0
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32
}

function keepInCommand(s: GameState): void {
  s.expectation = -100
  s.renown = Math.min(s.renown, RENOWN_GOAL - 45)
}

function step(s: GameState, rnd: () => number, candidate?: string, cautious = false): void {
  const any = <T>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)]
  if (s.phase === 'result') return continueTurn(s)
  if (s.phase === 'list') {
    const l = s.list!
    if (l.stage === 'claim') return listClaim(s, listStanding(s).eggsLeft[0])
    if (l.stage !== 'player') return listAdvance(s)
    const callable = s.figures.filter((f) => callPreview(s, f.id).available)
    if (callable.length) return listCall(s, any(callable).id)
    if (speakPreview(s).available) return listSpeak(s)
    if (giftPreview(s).available) return listGift(s)
    if (holdPreview(s).available) return listHold(s)
    throw new Error('stuck at the list')
  }
  const c = s.current!
  if (c.kind === 'event') return choose(s, any(currentView(s)!.options.filter((o) => o.available)).id)
  if (c.kind === 'putForward') {
    const eligible = eligibleCandidates(s)
    return putForward(s, eligible.find((o) => o.id === candidate)?.id ?? eligible[0]?.id ?? null)
  }
  const v = orderView(s)!
  const grave = cautious && ORDERS[c.templateId].stakes !== 'wounds'
  if (grave || v.freeDragons.length < v.dragons || rnd() < 0.2) return declineOrder(s)
  acceptOrder(s, v.freeDragons.slice(0, v.dragons).map((d) => d.id), v.riders.length && rnd() < 0.5 ? any(v.riders).id : null)
}

describe('a mission played at random', () => {
  it('sees at least twenty distinct cards in forty turns', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = newMission(seed)
      const rnd = lcg(seed)
      for (let i = 0; i < 2000 && s.phase !== 'ended' && s.turn < 41; i++) {
        keepInCommand(s)
        step(s, rnd, undefined, true)
      }
      expect(s.turn, `seed ${seed}`).toBe(41)
      expect(Object.keys(s.seen).length, `seed ${seed}`).toBeGreaterThanOrEqual(20)
    }
  })

  it('never strands the player, whatever is chosen', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = newMission(seed)
      const rnd = lcg(seed * 7919)
      for (let i = 0; i < 3000 && s.phase !== 'ended' && s.turn < 70; i++) step(s, rnd)
      for (const d of s.dragons) expect(officer(s, d.captainId).status, `seed ${seed}`).toBe('serving')
    }
  })

  it('settles a promise by who stood at the list', () => {
    const toListThree = (name: string) => {
      const s = newMission(3)
      choose(s, 'reeve')
      const rnd = lcg(11)
      while (s.nextList.number < 2) step(s, rnd)
      s.flags['promised:edmund'] = 2
      s.queue = []
      while ((s.nextList.number < 3 || s.phase === 'list') && s.phase !== 'ended') {
        keepInCommand(s)
        if (s.phase === 'event' && s.current?.kind === 'event') {
          const safe = currentView(s)!.options.filter((o) => o.available)
          choose(s, safe[safe.length - 1].id)
        } else step(s, rnd, name, true)
      }
      return s
    }
    const kept = toListThree('edmund')
    if (kept.phase !== 'ended' && officer(kept, 'edmund').status === 'serving') {
      expect(EVENTS['kin-promise-kept'].when!(kept)).toBe(true)
      expect(EVENTS['kin-promise-broken'].when!(kept)).toBe(false)
    }
    const broken = toListThree('harriet')
    if (broken.phase !== 'ended' && officer(broken, 'edmund').status === 'serving') {
      expect(EVENTS['kin-promise-broken'].when!(broken)).toBe(true)
      expect(EVENTS['kin-promise-kept'].when!(broken)).toBe(false)
    }
    expect(kept.phase === 'ended' && broken.phase === 'ended').toBe(false)
  })
})
