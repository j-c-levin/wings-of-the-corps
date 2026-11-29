import { beforeAll, describe, expect, it } from 'vitest'
import {
  BASE_SUCCESS,
  DECLINE_RENOWN,
  DRAGON_LOSS,
  ORDER_COIN,
  ORDER_RENOWN,
  POWER_STEP,
  RECORD_CAPTAIN,
  RECORD_RIDER,
  SKILL_STEP,
  EVENT_GAP,
  FAIL_PART,
  OFFICER_LOSS,
  LIST_REOPEN,
  LIST_TURNS,
  NO_MORE_LISTS,
  ODDS_CEIL,
} from '../src/game/balance'
import { PATRON_A_ID } from '../src/game/content/cast'
import { LAST_ERRAND } from '../src/game/flags'
import {
  ORDERS,
  acceptOrder,
  declineOrder,
  flyable,
  offerOrder,
  orderOdds,
  orderView,
  resolveReturns,
} from '../src/game/orders'
import { baseState, dragon, eligibleCandidates, figure, freeDragons, officer } from '../src/game/state'
import type { GameState, OrderTemplate } from '../src/game/types'

const template = (id: string, over: Partial<OrderTemplate>): OrderTemplate => ({
  id,
  title: `Test ${id}`,
  body: 'Fly somewhere for {asker}.',
  asker: 'admiralty',
  difficulty: 1,
  stakes: 'wounds',
  dragons: 1,
  minPower: 1,
  awayTurns: 2,
  notable: false,
  success: 'It went well.',
  failure: 'It went badly.',
  ...over,
})

beforeAll(() => {
  for (const t of [
    template('t-easy', {}),
    template('t-hard', { difficulty: 3 }),
    template('t-risky', { difficulty: 4, stakes: 'officer', notable: true }),
    template('t-patron', { asker: 'patron', difficulty: 2 }),
    template('t-pair', { dragons: 2, minPower: 2 }),
    template('t-lost', { difficulty: 4, stakes: 'dragon' }),
  ]) {
    ORDERS[t.id] = t
  }
})

function setup(seed: number, templateId: string, askerId: string | null = null): GameState {
  const s = baseState(seed)
  s.turn = 5
  officer(s, 'edmund').rank = 'captain'
  s.dragons.push({
    id: 'd1',
    name: 'Argent',
    breed: 'winchester',
    captainId: 'edmund',
    temper: 'proud',
    awayUntil: null,
    mendingUntil: null,
  })
  s.current = { kind: 'order', templateId, askerId }
  return s
}

function flyAndReturn(s: GameState, riderId: string | null = null): void {
  acceptOrder(s, ['d1'], riderId)
  s.turn = s.active[0].returnsOn
  resolveReturns(s)
}

function firstSeed(
  templateId: string,
  test: (s: GameState) => boolean,
  prepare: (s: GameState) => void = () => {},
  riderId: string | null = null,
): GameState {
  for (let seed = 1; seed < 2000; seed++) {
    const s = setup(seed, templateId)
    prepare(s)
    flyAndReturn(s, riderId)
    if (test(s)) return s
  }
  throw new Error('no seed found')
}

describe('orderOdds', () => {
  it('follows the balance formula for a Winchester on difficulty 1', () => {
    const s = setup(1, 't-easy')
    officer(s, 'edmund').skill = 4
    const odds = orderOdds(s, 't-easy', ['d1'], null)
    expect(odds.success).toBeCloseTo(BASE_SUCCESS[0] + SKILL_STEP)
    expect(odds.word).toBe('slight')
    expect(odds.atStake).toBe('wounds and time')
  })

  it('is lower on difficulty 3 and rises with power over the minimum', () => {
    const s = setup(1, 't-easy')
    const easy = orderOdds(s, 't-easy', ['d1'], null).success
    const hard = orderOdds(s, 't-hard', ['d1'], null).success
    expect(hard).toBeLessThan(easy)
    expect(hard).toBeCloseTo(BASE_SUCCESS[2])
    dragon(s, 'd1').breed = 'greyCopper'
    expect(orderOdds(s, 't-hard', ['d1'], null).success).toBeCloseTo(BASE_SUCCESS[2] + POWER_STEP)
  })

  it('names what is at stake', () => {
    const s = setup(1, 't-risky')
    expect(orderOdds(s, 't-risky', ['d1'], null).atStake).toBe('an officer’s life')
  })

  it('matches the rate at which orders actually succeed', () => {
    const p = orderOdds(setup(1, 't-hard'), 't-hard', ['d1'], null).success
    let wins = 0
    for (let seed = 1; seed <= 2000; seed++) {
      const s = setup(seed, 't-hard')
      flyAndReturn(s)
      if (s.renown > 0) wins++
    }
    expect(Math.abs(wins / 2000 - p)).toBeLessThan(0.03)
  })
})

describe('acceptOrder', () => {
  it('sends the dragon away until turn + awayTurns', () => {
    const s = setup(1, 't-easy')
    acceptOrder(s, ['d1'], null)
    expect(dragon(s, 'd1').awayUntil).toBe(5 + ORDERS['t-easy'].awayTurns)
    expect(freeDragons(s)).toEqual([])
    expect(s.active).toHaveLength(1)
    expect(s.phase).toBe('result')
    expect(s.result?.title).toBe('Test t-easy')
    expect(s.current).toBeNull()
  })

  it('the view says when the dragons would be back, as accepting then sets it', () => {
    const s = setup(1, 't-easy')
    const shown = orderView(s)!.returnsOn
    acceptOrder(s, ['d1'], null)
    expect(dragon(s, 'd1').awayUntil).toBe(shown)
  })

  it('throws when no dragon is free, and the view says so', () => {
    const s = setup(1, 't-easy')
    dragon(s, 'd1').mendingUntil = 9
    expect(orderView(s)?.freeDragons).toEqual([])
    expect(() => acceptOrder(s, ['d1'], null)).toThrow()
  })

  it('throws on the wrong number of dragons or an ineligible rider', () => {
    const s = setup(1, 't-pair')
    expect(() => acceptOrder(s, ['d1'], null)).toThrow()
    const t = setup(1, 't-easy')
    expect(() => acceptOrder(t, ['d1'], 'pell')).toThrow()
  })
})

describe('resolveReturns', () => {
  it('a success adds renown, coin and record and reports it', () => {
    const s = firstSeed('t-easy', (x) => x.renown > 0)
    expect(s.renown).toBe(ORDER_RENOWN[0])
    expect(s.coin).toBe(ORDER_COIN[0])
    expect(officer(s, 'edmund').record).toBe(RECORD_CAPTAIN)
    expect(s.reports).toHaveLength(1)
    expect(s.reports[0]).toMatchObject({ title: 'Test t-easy', text: 'It went well.' })
    expect(s.active).toEqual([])
    expect(freeDragons(s)).toHaveLength(1)
  })

  it('a notable success gives the rider record and a deed', () => {
    const s = firstSeed('t-risky', (x) => x.renown > 0, () => {}, 'pell')
    expect(officer(s, 'pell').record).toBe(RECORD_RIDER)
    expect(officer(s, 'pell').deeds).toHaveLength(1)
  })

  it('a patron who asked rises on success and falls on failure', () => {
    const win = firstSeed('t-patron', (x) => x.renown > 0, (x) => {
      x.current = { kind: 'order', templateId: 't-patron', askerId: 'harcourt' }
    })
    expect(figure(win, 'harcourt').tier).toBe(1)
    const loss = firstSeed('t-patron', (x) => x.renown === 0, (x) => {
      x.current = { kind: 'order', templateId: 't-patron', askerId: 'harcourt' }
    })
    expect(figure(loss, 'harcourt').tier).toBe(-1)
    expect(dragon(loss, 'd1').mendingUntil).toBeGreaterThan(loss.turn)
  })

  it('a failure costs a part of what success would pay, rising with expectation, exactly as the order shows', () => {
    let last = 0
    for (const expectation of [0, 12, 40]) {
      const shown = setup(1, 't-hard')
      shown.renown = 100
      shown.expectation = expectation
      const view = orderView(shown)!
      const pay = Number(view.gain[0].detail)
      const cost = Math.max(1, Math.round(FAIL_PART * pay))
      expect(view.failCost[0]).toEqual({ label: 'Renown', detail: `-${cost} if it fails`, tone: 'bad' })
      expect(cost).toBeGreaterThanOrEqual(last)
      last = cost
      const s = firstSeed('t-hard', (x) => x.reports[0].text === 'It went badly.', (x) => {
        x.renown = 100
        x.expectation = expectation
      })
      expect(s.renown).toBe(100 - cost)
    }
  })

  it('charges the failure cost shown when the order was accepted, however expectation moves', () => {
    let checked = 0
    for (let seed = 1; seed < 400 && checked < 5; seed++) {
      const s = setup(seed, 't-hard')
      s.renown = 100
      s.expectation = 10
      const shown = Number(/-(\d+)/.exec(orderView(s)!.failCost[0].detail)![1])
      acceptOrder(s, ['d1'], null)
      s.expectation = 60
      s.turn = s.active[0].returnsOn
      resolveReturns(s)
      if (s.reports[0].text !== 'It went badly.') continue
      expect(s.renown).toBe(100 - shown)
      checked++
    }
    expect(checked).toBe(5)
  })

  it('shows only the renown a failure can take, and never reports a zero row', () => {
    const s = setup(1, 't-hard')
    s.renown = 1
    expect(orderView(s)!.failCost[0]).toEqual({ label: 'Renown', detail: '-1 if it fails', tone: 'bad' })
    s.renown = 0
    expect(orderView(s)!.failCost.some((c) => c.label === 'Renown')).toBe(false)
    const lost = firstSeed('t-hard', (x) => x.reports[0].text === 'It went badly.')
    expect(lost.renown).toBe(0)
    expect(lost.reports[0].changes.some((c) => c.label === 'Renown' || c.label === 'Coin')).toBe(false)
  })

  it('lifts a patron for a delivered order only if they are still below +2 on return', () => {
    let checked = 0
    for (let seed = 1; seed < 400 && checked < 3; seed++) {
      const s = setup(seed, 't-patron', 'harcourt')
      figure(s, 'harcourt').tier = 1
      expect(orderView(s)!.gain.some((c) => c.label === figure(s, 'harcourt').name && c.detail === '+1 → +2')).toBe(true)
      acceptOrder(s, ['d1'], null)
      figure(s, 'harcourt').tier = 2
      s.turn = s.active[0].returnsOn
      resolveReturns(s)
      if (s.reports[0].text !== 'It went well.') continue
      expect(figure(s, 'harcourt').tier).toBe(2)
      const row = s.reports[0].changes.find((c) => c.label === figure(s, 'harcourt').name)
      expect(row).toEqual({ label: figure(s, 'harcourt').name, detail: 'already +2, no further regard', tone: 'neutral' })
      checked++
    }
    expect(checked).toBe(3)
  })

  it('decides an order by the odds shown when it was accepted', () => {
    const s = setup(1, 't-hard')
    const shown = orderOdds(s, 't-hard', ['d1'], null).success
    acceptOrder(s, ['d1'], null)
    expect(s.active[0].success).toBe(shown)
    officer(s, 'edmund').skill = 10
    s.active[0].success = 0
    s.turn = s.active[0].returnsOn
    resolveReturns(s)
    expect(s.reports[0].text).toBe('It went badly.')
  })

  it('shows a patron asker’s step down among the failure costs', () => {
    const s = setup(1, 't-patron', 'harcourt')
    s.renown = 20
    expect(orderView(s)!.failCost.map((c) => c.label)).toEqual(['Renown', 'Sir Josiah Harcourt', 'The dragon'])
  })

  it('a failure with officer stakes can kill the rider and spare the captain', () => {
    const s = firstSeed(
      't-risky',
      (x) => officer(x, 'pell').status === 'dead' && officer(x, 'edmund').status === 'serving',
      () => {},
      'pell',
    )
    expect(s.dragons).toHaveLength(1)
    expect(s.reports[0].changes.some((c) => c.label === 'Jem Pell' && c.tone === 'bad')).toBe(true)
  })

  it('puts every officer aboard at risk, the rider as well as the captain', () => {
    let failures = 0
    let riders = 0
    let captains = 0
    for (let seed = 1; seed <= 3000; seed++) {
      const s = setup(seed, 't-risky')
      acceptOrder(s, ['d1'], 'pell')
      s.active[0].success = 0
      s.turn = s.active[0].returnsOn
      resolveReturns(s)
      failures++
      if (officer(s, 'pell').status === 'dead') riders++
      if (officer(s, 'edmund').status === 'dead') captains++
    }
    expect(Math.abs(riders / failures - 1 / OFFICER_LOSS)).toBeLessThan(0.04)
    expect(Math.abs(captains / failures - 1 / OFFICER_LOSS)).toBeLessThan(0.04)
  })

  it('kills no one on a failure where only wounds are at stake', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = setup(seed, 't-hard')
      acceptOrder(s, ['d1'], null)
      s.active[0].success = 0
      s.turn = s.active[0].returnsOn
      resolveReturns(s)
      expect(s.officers.every((o) => o.status === 'serving')).toBe(true)
      expect(s.dragons).toHaveLength(1)
    }
  })

  it('a dead captain loses the dragon', () => {
    const s = firstSeed('t-risky', (x) => officer(x, 'edmund').status === 'dead')
    expect(s.dragons).toEqual([])
  })

  it('a dead captain’s dragon passes to the officer held for it', () => {
    const s = firstSeed(
      't-risky',
      (x) => officer(x, 'edmund').status === 'dead',
      (x) => {
        officer(x, 'marsh').heldForDragonId = 'd1'
      },
    )
    expect(dragon(s, 'd1').captainId).toBe('marsh')
    expect(officer(s, 'marsh')).toMatchObject({ rank: 'captain', heldForDragonId: null })
  })
})

describe('dragon stakes', () => {
  it('a failure can lose the dragon, releasing holds and unseating the captain', () => {
    const s = firstSeed(
      't-lost',
      (x) => x.dragons.length === 0 && officer(x, 'edmund').status === 'serving',
      (x) => {
        officer(x, 'marsh').heldForDragonId = 'd1'
      },
    )
    expect(officer(s, 'marsh').heldForDragonId).toBeNull()
    expect(officer(s, 'edmund')).toMatchObject({ status: 'serving', rank: 'lieutenant', deeds: ['Lost Argent'] })
    expect(eligibleCandidates(s).map((o) => o.id)).toContain('edmund')
    expect(s.reports[0].changes.some((c) => c.label === 'Argent' && c.detail === 'lost')).toBe(true)
  })

  it('schedules lists again when a full wing loses a dragon', () => {
    const s = firstSeed(
      't-lost',
      (x) => x.dragons.length === 0,
      (x) => {
        x.nextList = { onTurn: NO_MORE_LISTS, number: 3, eggs: ['greyCopper'] }
      },
    )
    expect(s.nextList.onTurn).toBe(Math.max(LIST_TURNS[2], s.turn + LIST_REOPEN))
    expect(s.nextList.number).toBe(3)
    expect(s.reports[0].changes).toContainEqual({
      label: 'The next list',
      detail: `turn ${s.nextList.onTurn}`,
      tone: 'neutral',
    })
  })

  it('leaves a scheduled list alone when a dragon is lost', () => {
    const s = firstSeed(
      't-lost',
      (x) => x.dragons.length === 0,
      (x) => {
        x.nextList = { onTurn: 30, number: 3, eggs: ['greyCopper'] }
      },
    )
    expect(s.nextList.onTurn).toBe(30)
  })

  it('loses the dragon at about DRAGON_LOSS of failures, or with its captain', () => {
    let failures = 0
    let losses = 0
    for (let seed = 1; seed <= 3000; seed++) {
      const s = setup(seed, 't-lost')
      flyAndReturn(s)
      if (s.renown === 0) failures++
      if (s.dragons.length === 0) losses++
    }
    const expected = 1 - (1 - 1 / OFFICER_LOSS) * (1 - 1 / DRAGON_LOSS)
    expect(Math.abs(losses / failures - expected)).toBeLessThan(0.04)
  })
})

describe('a two-dragon order', () => {
  function pair(seed: number): GameState {
    const s = setup(seed, 't-pair')
    officer(s, 'reeve').rank = 'captain'
    officer(s, 'reeve').skill = 3
    s.dragons.push({ ...dragon(s, 'd1'), id: 'd2', name: 'Bellwether', captainId: 'reeve' })
    return s
  }

  it('counts both dragons in the odds', () => {
    const s = pair(1)
    expect(orderOdds(s, 't-pair', ['d1', 'd2'], null).success).toBeCloseTo(BASE_SUCCESS[0])
    dragon(s, 'd2').breed = 'greyCopper'
    expect(orderOdds(s, 't-pair', ['d1', 'd2'], null).success).toBeCloseTo(Math.min(ODDS_CEIL, BASE_SUCCESS[0] + POWER_STEP))
  })

  it('sends both away and brings both back', () => {
    for (let seed = 1; seed < 50; seed++) {
      const s = pair(seed)
      acceptOrder(s, ['d1', 'd2'], null)
      expect(freeDragons(s)).toEqual([])
      s.turn = s.active[0].returnsOn
      resolveReturns(s)
      if (s.renown === 0) continue
      expect(freeDragons(s).map((d) => d.id)).toEqual(['d1', 'd2'])
      expect(officer(s, 'edmund').record).toBe(RECORD_CAPTAIN)
      expect(officer(s, 'reeve').record).toBe(RECORD_CAPTAIN)
      return
    }
    throw new Error('no success found')
  })
})

describe('declineOrder', () => {
  it('declining the Admiralty costs renown', () => {
    const s = setup(1, 't-hard')
    s.renown = 10
    expect(orderView(s)?.declineCost).toEqual([
      { label: 'Renown', detail: `-${DECLINE_RENOWN[2]}`, tone: 'bad' },
    ])
    declineOrder(s)
    expect(s.renown).toBe(10 - DECLINE_RENOWN[2])
    expect(s.phase).toBe('result')
    expect(s.result?.changes).toHaveLength(1)
    expect(s.figures.every((f) => f.memory.length === 0)).toBe(true)
  })

  it('pays a refusal it cannot afford in renown with one step of an Admiralty figure’s regard, as the preview says', () => {
    const s = setup(1, 't-lost')
    s.renown = 0
    figure(s, 'cray').tier = 1
    const shown = orderView(s)!.declineCost
    expect(shown).toEqual([{ label: 'Admiral Cray', detail: '+1 → 0', tone: 'bad' }])
    declineOrder(s)
    expect(s.renown).toBe(0)
    expect(figure(s, 'cray').tier).toBe(0)
    expect(figure(s, 'wetherby').tier).toBe(0)
    expect(s.result?.changes).toEqual(shown)
    expect(figure(s, 'cray').memory).toEqual(['you turned down the Admiralty’s orders'])
  })

  it('takes what renown there is and one step of regard, never more', () => {
    const s = setup(1, 't-easy')
    ORDERS['t-dear'] = { ...ORDERS['t-easy'], id: 't-dear', difficulty: 4 }
    s.current = { kind: 'order', templateId: 't-dear', askerId: null }
    DECLINE_RENOWN[3] += 2
    try {
      s.renown = 1
      const shown = orderView(s)!.declineCost
      expect(shown.map((c) => c.label)).toEqual(['Renown', 'Sir Anthony Wetherby'])
      declineOrder(s)
      expect(s.renown).toBe(0)
      expect(s.figures.filter((f) => f.tier < 0).map((f) => f.id).sort()).toEqual(['fane', 'wetherby'])
    } finally {
      DECLINE_RENOWN[3] -= 2
    }
  })

  it('declining a patron costs one tier, and they remember it as a thing you did', () => {
    const s = setup(1, 't-patron', PATRON_A_ID)
    declineOrder(s)
    expect(figure(s, PATRON_A_ID).tier).toBe(0)
    expect(s.renown).toBe(0)
    expect(figure(s, PATRON_A_ID).memory).toEqual(['you would not fly his errand'])
  })
})

describe('orderView', () => {
  it('offers riders only on notable orders', () => {
    const s = setup(1, 't-easy')
    expect(orderView(s)?.riders).toEqual([])
    s.current = { kind: 'order', templateId: 't-risky', askerId: null }
    officer(s, 'marsh').heldForDragonId = 'd1'
    const riders = orderView(s)?.riders.map((o) => o.id)
    expect(riders).toContain('pell')
    expect(riders).not.toContain('marsh')
    expect(riders).not.toContain('edmund')
  })

  it('fills the asker into the body', () => {
    const s = setup(1, 't-patron', PATRON_A_ID)
    const v = orderView(s)
    expect(v?.body).toBe('Fly somewhere for Lord Barham.')
    expect(v?.asker?.id).toBe(PATRON_A_ID)
  })
})

describe('the errand flag', () => {
  it('records the turn a patron order is accepted, and not an Admiralty one', () => {
    const s = setup(1, 't-easy')
    acceptOrder(s, ['d1'], null)
    expect(s.flags[LAST_ERRAND]).toBeUndefined()
    const p = setup(1, 't-patron', PATRON_A_ID)
    p.turn = 7
    acceptOrder(p, ['d1'], null)
    expect(p.flags[LAST_ERRAND]).toBe(7)
  })
})

describe('offerOrder', () => {
  it('only lets a patron between -1 and +2 ask', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = setup(seed, 't-easy')
      expect(offerOrder(s)).toBe(true)
      const c = s.current
      if (c?.kind !== 'order') throw new Error('expected an order')
      if (ORDERS[c.templateId].asker === 'patron') {
        const f = figure(s, c.askerId!)
        expect(f.role).toBe('patron')
        expect(f.tier).toBeGreaterThanOrEqual(-1)
        expect(f.tier).toBeLessThanOrEqual(2)
      } else {
        expect(c.askerId).toBeNull()
      }
    }
  })

  it('offers every flyable template once before any repeats, then the least recently used', () => {
    const s = setup(1, 't-easy')
    const offered: string[] = []
    while (offerOrder(s)) {
      const c = s.current
      if (c?.kind !== 'order') throw new Error('expected an order')
      expect(offered).not.toContain(c.templateId)
      offered.push(c.templateId)
    }
    const flyableNow = Object.values(ORDERS).filter((o) => (o.when?.(s) ?? true) && flyable(s, o))
    expect(offered).toHaveLength(flyableNow.length)
    for (const [i, id] of offered.entries()) s.seen[`order:${id}`] = i
    s.turn += EVENT_GAP + offered.length
    offerOrder(s)
    expect(s.current).toMatchObject({ kind: 'order', templateId: offered[0] })
  })

  it('draws an Admiralty order when no patron qualifies', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = setup(seed, 't-easy')
      for (const f of s.figures) if (f.role === 'patron') f.tier = 3
      offerOrder(s)
      const c = s.current
      if (c?.kind !== 'order') throw new Error('expected an order')
      expect(ORDERS[c.templateId].asker).toBe('admiralty')
    }
  })
})
