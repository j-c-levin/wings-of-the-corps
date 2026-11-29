import { beforeAll, describe, expect, it } from 'vitest'
import {
  EXPECT_CAP,
  KIN_GRIEF,
  ORDER_COIN,
  ORDER_SHARE,
  RENOWN_GOAL,
} from '../src/game/balance'
import { ALL_ORDERS } from '../src/game/content/orders'
import { EVENTS, choose, orderShare } from '../src/game/events'
import { listAdvance, listCall, listClaim, listHold, listStanding, callPreview } from '../src/game/list'
import { ORDERS, acceptOrder, orderView, resolveReturns } from '../src/game/orders'
import { baseState, figure, officer } from '../src/game/state'
import { continueTurn, newMission } from '../src/game/turn'
import type { Breed, EventTemplate, GameState, OrderTemplate } from '../src/game/types'
import { runBot } from '../scripts/simulate'

const order = (id: string, over: Partial<OrderTemplate>): OrderTemplate => ({
  id,
  title: `The ${id}`,
  body: 'Fly somewhere for {asker}.',
  asker: 'admiralty',
  difficulty: 1,
  stakes: 'wounds',
  dragons: 1,
  minPower: 1,
  awayTurns: 2,
  notable: true,
  success: 'It went well.',
  failure: 'It went badly.',
  ...over,
})

beforeAll(() => {
  for (const t of [
    order('r-wounds', { difficulty: 2 }),
    order('r-officer', { difficulty: 3, stakes: 'officer' }),
    order('r-dragon', { difficulty: 4, stakes: 'dragon' }),
    order('r-patron', { difficulty: 3, stakes: 'officer', asker: 'patron' }),
  ]) {
    ORDERS[t.id] = t
  }
})

function wing(seed: number, breeds: Breed[] = ['winchester']): GameState {
  const s = baseState(seed)
  s.turn = 10
  s.nextList = { onTurn: 40, number: 2, eggs: ['winchester'] }
  const captains = ['edmund', 'harriet', 'reeve']
  breeds.forEach((breed, i) => {
    officer(s, captains[i]).rank = 'captain'
    s.dragons.push({ id: `d${i + 1}`, name: `D${i + 1}`, breed, captainId: captains[i], temper: 'proud', awayUntil: null, mendingUntil: null })
  })
  return s
}

function offer(s: GameState, templateId: string, askerId: string | null = null): void {
  s.current = { kind: 'order', templateId, askerId }
  s.phase = 'event'
}

const renownOf = (detail: string) => Math.abs(Number(/[+-]?\d+/.exec(detail)![0]))

describe('the price of failure is paid in bodies and time', () => {
  it('costs a third to a half of what success would pay, for every order, asker and expectation', () => {
    for (const t of ALL_ORDERS) {
      for (const expectation of [0, 10, 20, EXPECT_CAP]) {
        const s = wing(1, ['greyCopper', 'yellowReaper'])
        s.renown = 100
        s.expectation = expectation
        offer(s, t.id, t.asker === 'patron' ? 'harcourt' : null)
        const v = orderView(s)!
        const gain = renownOf(v.gain[0].detail)
        const fail = renownOf(v.failCost[0].detail)
        expect(fail, t.id).toBeGreaterThanOrEqual(1)
        expect(fail, t.id).toBeGreaterThanOrEqual(Math.floor(gain / 3))
        expect(fail, t.id).toBeLessThanOrEqual(Math.ceil(gain / 2))
      }
    }
  })

  it('states the bodily stakes in plain words with their chances', () => {
    const s = wing(1)
    s.renown = 20
    offer(s, 'r-wounds')
    expect(orderView(s)!.failCost.map((c) => c.label)).toEqual(['Renown', 'The dragon'])
    for (const o of s.officers) o.kinOf = null
    offer(s, 'r-officer')
    expect(orderView(s)!.failCost.slice(2)).toEqual([
      { label: 'Each officer aboard', detail: 'may be lost (1 in 2) if it fails', tone: 'bad' },
      { label: 'If a captain falls', detail: 'the dragon is lost with them if it fails', tone: 'bad' },
    ])
    offer(s, 'r-dragon')
    expect(orderView(s)!.failCost.slice(2)).toEqual([
      { label: 'Each officer aboard', detail: 'may be lost (1 in 2) if it fails', tone: 'bad' },
      { label: 'If a captain falls', detail: 'the dragon is lost with them if it fails', tone: 'bad' },
      { label: 'The dragon', detail: 'may be lost (1 in 2) if it fails', tone: 'bad' },
    ])
  })

  it('says when an officer held beside the dragon would take it on', () => {
    const s = wing(1, ['winchester', 'winchester'])
    for (const o of s.officers) o.kinOf = null
    offer(s, 'r-officer')
    officer(s, 'marsh').heldForDragonId = 'd1'
    expect(orderView(s)!.failCost.at(-1)!.detail).toBe('the dragon is lost with them, unless an officer is held for it if it fails')
    officer(s, 'pell').heldForDragonId = 'd2'
    expect(orderView(s)!.failCost.at(-1)!.detail).toBe('the officer held beside the dragon takes it on if it fails')
  })

  it('makes the order wait on the wounded: grounded dragons draw fewer orders', () => {
    const s = wing(1, ['winchester', 'winchester'])
    expect(orderShare(s)).toBe(ORDER_SHARE)
    s.dragons[1].mendingUntil = 20
    expect(orderShare(s)).toBeCloseTo(ORDER_SHARE / 4)
    s.dragons[1].mendingUntil = null
    s.dragons[1].awayUntil = 20
    expect(orderShare(s)).toBe(ORDER_SHARE)
  })

  it('warns of the patron whose kin could fall', () => {
    const s = wing(1)
    offer(s, 'r-officer')
    const kin = orderView(s)!.failCost.filter((c) => c.label === 'Lord Barham' || c.label === 'Lady Ashcombe')
    expect(kin).toEqual([
      { label: 'Lord Barham', detail: `-${KIN_GRIEF} if Edmund Barham falls, if it fails`, tone: 'bad' },
      { label: 'Lady Ashcombe', detail: `-${KIN_GRIEF} if Harriet Ashcombe falls, if it fails`, tone: 'bad' },
    ])
    offer(s, 'r-wounds')
    expect(orderView(s)!.failCost.some((c) => c.label === 'Lord Barham')).toBe(false)
  })

  it('costs a fallen officer’s patron dearly, and they remember it', () => {
    let checked = false
    for (let seed = 1; seed < 400 && !checked; seed++) {
      const s = wing(seed)
      figure(s, 'barham').tier = 1
      offer(s, 'r-officer')
      acceptOrder(s, ['d1'], null)
      s.active[0].success = 0
      s.turn = s.active[0].returnsOn
      resolveReturns(s)
      if (officer(s, 'edmund').status !== 'dead') continue
      expect(figure(s, 'barham').tier).toBe(1 - KIN_GRIEF)
      expect(figure(s, 'barham').memory).toContain('you lost Edmund Barham on the r-officer')
      expect(s.reports[0].changes).toContainEqual({ label: 'Lord Barham', detail: `+1 → ${1 - KIN_GRIEF}`, tone: 'bad' })
      checked = true
    }
    expect(checked).toBe(true)
  })

  it('remembers a failed errand as something you did to the patron', () => {
    const s = wing(1)
    offer(s, 'r-patron', 'harcourt')
    acceptOrder(s, ['d1'], null)
    s.active[0].success = 0
    s.turn = s.active[0].returnsOn
    resolveReturns(s)
    expect(figure(s, 'harcourt').memory).toContain('you let him down over the r-patron')
  })

  it('risks an officer on every difficulty-3 order and the dragon on every difficulty-4 one', () => {
    for (const t of ALL_ORDERS) {
      if (t.difficulty === 3) expect(t.stakes, t.id).toBe('officer')
      if (t.difficulty === 4) expect(t.stakes, t.id).toBe('dragon')
      if (t.difficulty <= 2 && t.asker === 'admiralty') expect(t.stakes, t.id).toBe('wounds')
    }
  })
})

describe('what an order pays', () => {
  it('never lets two or three orders make a mission', () => {
    const best = (d: number) => {
      const s = wing(1, ['yellowReaper', 'yellowReaper'])
      s.expectation = EXPECT_CAP
      return Math.max(
        ...ALL_ORDERS.filter((t) => t.difficulty === d).map((t) => {
          offer(s, t.id, t.asker === 'patron' ? 'harcourt' : null)
          return renownOf(orderView(s)!.gain[0].detail)
        }),
      )
    }
    expect(3 * best(3)).toBeLessThan(RENOWN_GOAL)
    expect(2 * best(4)).toBeLessThan(RENOWN_GOAL)
  })

  it('pays no coin for routine orders, and little for hard ones', () => {
    expect(ORDER_COIN.slice(0, 2)).toEqual([0, 0])
    expect(Math.max(...ORDER_COIN)).toBeLessThanOrEqual(2)
  })
})

describe('memory reads as things done', () => {
  const crossing: EventTemplate = {
    id: 'x-crossing',
    category: 'society',
    title: 'A Crossing',
    body: '',
    cast: () => ({ a: 'ashcombe', b: 'barham' }),
    options: [
      { id: 'memo', label: 'Memo', effects: [{ t: 'tier', figure: 'a', by: -1, memo: 'you put {b}’s man before her' }], result: '' },
      { id: 'favour', label: 'Favour', effects: [{ t: 'tier', figure: 'b', by: 1 }, { t: 'tier', figure: 'a', by: -1 }], result: '' },
      { id: 'cross', label: 'Cross', effects: [{ t: 'tier', figure: 'a', by: -1 }], result: '' },
    ],
  }
  beforeAll(() => {
    EVENTS[crossing.id] = crossing
    return () => {
      delete EVENTS[crossing.id]
    }
  })

  const after = (optionId: string): string[] => {
    const s = baseState(1)
    s.current = { kind: 'event', templateId: crossing.id, slots: { a: 'ashcombe', b: 'barham' } }
    choose(s, optionId)
    return figure(s, 'ashcombe').memory
  }

  it('uses the option’s memo, filled', () => {
    expect(after('memo')).toEqual(['you put Lord Barham’s man before her'])
  })

  it('falls back to whom you favoured over them', () => {
    expect(after('favour')).toEqual(['you favoured Lord Barham over her'])
  })

  it('falls back to the matter itself when nobody else gained', () => {
    expect(after('cross')).toEqual(['you crossed her in the matter of a Crossing'])
  })

  it('brings the grievance to the list in a sentence that reads', () => {
    const s = newMission(1)
    choose(s, 'reeve')
    expect(figure(s, 'ashcombe').memory).toEqual(['you put forward Tom Reeve over her niece'])
    figure(s, 'ashcombe').tier = -1
    continueTurn(s)
    const said: string[] = []
    while (s.phase === 'list') {
      const l = s.list!
      if (l.stage === 'player') {
        const friend = s.figures.find((f) => callPreview(s, f.id).available)
        if (friend) listCall(s, friend.id)
        else listHold(s)
      } else if (l.stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
      else {
        if (l.stage === 'done') said.push(...l.moves.map((m) => m.text))
        listAdvance(s)
      }
    }
    expect(said).toContain(
      'Lady Ashcombe has not forgotten that you put forward Tom Reeve over her niece, and makes sure the board does not either.',
    )
  })
})

describe('the bots', () => {
  it('counts the orders taken by danger word, and the dead and the lost', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = runBot('reckless', seed)
      expect(Object.values(r.taken).reduce((a, b) => a + b, 0)).toBe(r.accepted)
      expect(r.declined).toBe(r.caughtShort)
      expect(r.killed + r.dragonsLost).toBeLessThanOrEqual(r.bites)
    }
  })

  it('never sends steady’s only dragon where it could be lost, and always puts a rider aboard for reckless', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const bot of ['steady', 'reckless'] as const) {
        let flying = 0
        runBot(bot, seed, (_line, s) => {
          if (s.active.length <= flying) {
            flying = s.active.length
            return
          }
          flying = s.active.length
          const a = s.active.at(-1)!
          if (a.returnsOn <= s.turn) return
          const t = ORDERS[a.templateId]
          if (bot === 'steady' && s.dragons.length === 1) {
            const heir = s.officers.some((o) => o.status === 'serving' && o.heldForDragonId === a.dragonIds[0])
            expect(t.stakes === 'wounds' || (t.stakes === 'officer' && heir), `${seed} ${t.id}`).toBe(true)
          }
          if (bot === 'reckless' && t.notable) {
            const others = new Set(s.active.slice(0, -1).map((x) => x.riderId))
            const free = s.officers.some(
              (o) => o.status === 'serving' && o.rank !== 'captain' && o.heldForDragonId === null && !others.has(o.id),
            )
            if (free) expect(a.riderId, `${seed} ${t.id}`).not.toBeNull()
          }
        })
      }
    }
  })
})
