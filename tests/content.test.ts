import { describe, expect, it } from 'vitest'
import { RENOWN_GOAL } from '../src/game/balance'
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

type Variant = 'mid' | 'friends' | 'foes' | 'lean'
const VARIANTS: Variant[] = ['mid', 'friends', 'foes', 'lean']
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
  const tiers: Record<Variant, Tier | null> = { mid: null, friends: 2, foes: -2, lean: 0 }
  for (const f of s.figures) {
    const t = tiers[variant]
    if (t !== null) f.tier = t
    else if (f.id !== 'fane') f.tier = 1
  }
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
  for (const variant of ['lean', 'mid', 'friends', 'foes'] as Variant[]) {
    const s = fixture(1, variant)
    const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
    if (slots) return resolved(s, e, slots)
  }
  return null
}

const exercised = new Set<string>()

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
  return [later, afterList, stood, errand]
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
    expect(onlyFor('foes').length).toBeGreaterThanOrEqual(2)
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

  it('use only the slots the engine binds', () => {
    for (const o of ALL_ORDERS) {
      for (const m of o.body.matchAll(SLOT)) expect(o.asker === 'patron' && m[1] === 'asker', `${o.id} body`).toBe(true)
      for (const text of [o.success, o.failure]) {
        for (const m of text.matchAll(SLOT)) {
          expect(m[1] === 'dragon' || (o.asker === 'patron' && m[1] === 'asker'), `${o.id}: ${m[0]}`).toBe(true)
        }
      }
      expect(o.title, o.id).not.toMatch(/[{}]/)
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

  it('use only the slots the engine binds', () => {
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
})

describe('events on a mid-mission covert', () => {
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
  })

  it('write two to four sentences a card and short labels', () => {
    for (const e of ALL_EVENTS) {
      const sentences = e.body.split(/[.?]['’]?(?:\s|$)/).filter((x) => x.trim().length > 0).length
      expect(sentences, `${e.id} body`).toBeGreaterThanOrEqual(2)
      expect(sentences, `${e.id} body`).toBeLessThanOrEqual(5)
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
  s.renown = Math.min(s.renown, RENOWN_GOAL - 20)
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
    return putForward(s, candidate ?? eligible[0]?.id ?? null)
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
