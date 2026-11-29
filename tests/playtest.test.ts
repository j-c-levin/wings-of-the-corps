import { beforeAll, describe, expect, it } from 'vitest'
import {
  CALL_LIFT,
  EXPECT_CAP,
  EXTREME_WEIGHT,
  GIFT_COST,
  KIN_BONUS,
  ORDER_COIN,
  ORDER_RENOWN,
  POWER,
  RECORD_CAPTAIN,
  RECORD_RIDER,
  RENOWN_GOAL,
  STAKES_RENOWN,
} from '../src/game/balance'
import { breedView } from '../src/game/breeds'
import { EVENTS, choose, eligibleEvents, eventWeight, instantiate, pickNext } from '../src/game/events'
import {
  callPreview,
  figureRead,
  listAdvance,
  listCall,
  listClaim,
  listHold,
  listStanding,
} from '../src/game/list'
import {
  ORDERS,
  acceptOrder,
  dragonOdds,
  flyable,
  offerOrder,
  orderOdds,
  orderView,
  resolveReturns,
} from '../src/game/orders'
import {
  baseState,
  checkEnding,
  dragonStatus,
  figure,
  freeDragons,
  gainRenown,
  officer,
  raiseExpectation,
  standingRead,
  turnsToList,
} from '../src/game/state'
import { continueTurn, newMission, putForward } from '../src/game/turn'
import type { Breed, Dragon, EventTemplate, GameState, OrderTemplate } from '../src/game/types'

const order = (id: string, over: Partial<OrderTemplate>): OrderTemplate => ({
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
    order('p-easy', { notable: true }),
    order('p-grave', { difficulty: 3, stakes: 'officer', notable: true }),
    order('p-patron', { asker: 'patron', difficulty: 2 }),
    order('p-pair', { dragons: 2, minPower: 2 }),
    order('p-heavy', { minPower: 2 }),
  ]) {
    ORDERS[t.id] = t
  }
})

const wyvern = (id: string, breed: Breed, captainId: string, over: Partial<Dragon> = {}): Dragon => ({
  id,
  name: id,
  breed,
  captainId,
  temper: 'proud',
  awayUntil: null,
  mendingUntil: null,
  ...over,
})

function wing(seed: number, breeds: Breed[] = ['winchester']): GameState {
  const s = baseState(seed)
  s.turn = 10
  s.nextList = { onTurn: 40, number: 2, eggs: ['winchester'] }
  const captains = ['edmund', 'harriet', 'reeve', 'marsh']
  breeds.forEach((b, i) => {
    officer(s, captains[i]).rank = 'captain'
    s.dragons.push(wyvern(`d${i + 1}`, b, captains[i]))
  })
  return s
}

function offer(s: GameState, templateId: string, askerId: string | null = null): void {
  s.current = { kind: 'order', templateId, askerId }
  s.phase = 'event'
}

function returnOn(s: GameState, success: boolean): void {
  s.active[0].success = success ? 1 : 0
  s.turn = s.active[0].returnsOn
  resolveReturns(s)
}

describe('A1: what an order pays', () => {
  it('shows renown, coin, captain and rider record, and the asker’s regard', () => {
    const s = wing(1)
    offer(s, 'p-easy')
    const gain = orderView(s)!.gain
    expect(ORDER_COIN[0]).toBe(0)
    expect(gain.map((c) => [c.label, c.detail])).toEqual([
      ['Renown', `+${ORDER_RENOWN[0]}`],
      ['Captain', `record +${RECORD_CAPTAIN}`],
      ['Rider, if one goes', `record +${RECORD_RIDER}, and the deed`],
    ])
    offer(s, 'p-patron', 'barham')
    expect(orderView(s)!.gain.at(-1)).toMatchObject({ label: 'Lord Barham', detail: '+1 → +2' })
  })

  it('pays exactly what it showed, fixed when the order was accepted', () => {
    const s = wing(2)
    s.expectation = 0
    offer(s, 'p-patron', 'barham')
    const shown = orderView(s)!.gain
    const renown = Number(shown[0].detail)
    const coin = Number(shown.find((c) => c.label === 'Coin')?.detail ?? 0)
    acceptOrder(s, ['d1'], null)
    s.renown = 10
    s.coin = 0
    figure(s, 'barham').tier = 0
    returnOn(s, true)
    expect(s.renown).toBe(10 + renown)
    expect(s.coin).toBe(coin)
    expect(figure(s, 'barham').tier).toBe(1)
    expect(officer(s, 'edmund').record).toBe(RECORD_CAPTAIN)
  })
})

describe('A2: pay rises with danger, and failure bites', () => {
  it('pays more for each step of difficulty and of stakes', () => {
    for (let d = 1; d < ORDER_RENOWN.length; d++) expect(ORDER_RENOWN[d]).toBeGreaterThan(ORDER_RENOWN[d - 1] + 1)
    expect(STAKES_RENOWN.officer).toBeGreaterThan(STAKES_RENOWN.wounds)
    expect(STAKES_RENOWN.dragon).toBeGreaterThan(STAKES_RENOWN.officer)
    const s = wing(1)
    offer(s, 'p-easy')
    const easy = Number(orderView(s)!.gain[0].detail)
    offer(s, 'p-grave')
    const grave = Number(orderView(s)!.gain[0].detail)
    expect(grave).toBeGreaterThanOrEqual(3 * easy)
  })

  it('shows the wound, the officer and the dragon at stake among the failure costs', () => {
    const s = wing(1)
    s.renown = 20
    offer(s, 'p-grave')
    expect(orderView(s)!.failCost.slice(1, 4)).toEqual([
      { label: 'The dragon', detail: 'grounded 5 to 8 turns if it fails', tone: 'bad' },
      { label: 'Each officer aboard', detail: 'may be lost (1 in 2) if it fails', tone: 'bad' },
      { label: 'If a captain falls', detail: 'the dragon is lost with them if it fails', tone: 'bad' },
    ])
  })

  it('grounds the dragon when an order fails', () => {
    const s = wing(3)
    offer(s, 'p-easy')
    acceptOrder(s, ['d1'], null)
    returnOn(s, false)
    expect(dragonStatus(s, 'd1').state).toBe('mending')
    expect(freeDragons(s)).toHaveLength(0)
    expect(s.reports[0].changes.some((c) => c.label === 'd1' && c.detail.startsWith('mending'))).toBe(true)
  })

  it('can kill the rider on a failed order with an officer at stake', () => {
    let killed = 0
    for (let seed = 1; seed <= 60; seed++) {
      const s = wing(seed)
      offer(s, 'p-grave')
      acceptOrder(s, ['d1'], 'pell')
      returnOn(s, false)
      if (officer(s, 'pell').status === 'dead') killed++
    }
    expect(killed).toBeGreaterThan(10)
  })
})

describe('A3: one-button cards', () => {
  it('never offers an order the free dragons cannot fly', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const s = wing(seed, seed % 2 ? ['winchester'] : ['winchester', 'greyling'])
      if (seed % 3 === 0) s.dragons[0].awayUntil = 30
      for (let i = 0; i < 6; i++) {
        s.turn += 9
        if (!offerOrder(s)) break
        const c = s.current
        if (c?.kind !== 'order') throw new Error('expected an order')
        const t = ORDERS[c.templateId]
        expect(flyable(s, t)).toBe(true)
        expect(freeDragons(s).length).toBeGreaterThanOrEqual(t.dragons)
      }
    }
  })

  it('holds back an order needing power 2 from a wing of couriers, and offers it to a fighter', () => {
    expect(flyable(wing(1, ['winchester']), ORDERS['p-heavy'])).toBe(false)
    expect(flyable(wing(1, ['winchester', 'winchester']), ORDERS['p-pair'])).toBe(true)
    expect(flyable(wing(1, ['greyCopper']), ORDERS['p-heavy'])).toBe(true)
  })
})

describe('A4: each free dragon’s odds', () => {
  it('lists every free dragon with the odds orderOdds gives, and marks the best', () => {
    const s = wing(1, ['winchester', 'yellowReaper', 'greyling'])
    s.dragons[2].awayUntil = 20
    offer(s, 'p-grave')
    const choices = dragonOdds(s, 'p-grave')
    expect(choices.map((c) => c.dragonIds)).toEqual([['d1'], ['d2']])
    for (const c of choices) expect(c.odds).toEqual(orderOdds(s, 'p-grave', c.dragonIds, null))
    expect(choices.filter((c) => c.best).map((c) => c.dragonIds)).toEqual([['d2']])
    expect(orderView(s)!.choices).toEqual(choices)
  })

  it('offers pairs for a pair order, and on equal odds keeps the stronger dragon home', () => {
    const s = wing(1, ['winchester', 'greyCopper', 'greyling'])
    const choices = dragonOdds(s, 'p-pair')
    expect(choices).toHaveLength(3)
    expect(choices.filter((c) => c.best)).toHaveLength(1)
    expect(choices.find((c) => c.best)!.dragonIds).toEqual(['d1', 'd3'])
  })
})

describe('A5: the last return is not lost at the ending', () => {
  it('puts the report of the order that wins the mission in the epilogue', () => {
    const s = wing(4)
    offer(s, 'p-easy')
    acceptOrder(s, ['d1'], null)
    s.active[0].success = 1
    s.renown = RENOWN_GOAL - 1
    s.turn = s.active[0].returnsOn - 1
    continueTurn(s)
    expect(s.ending).toBe('promoted')
    expect(s.reports).toHaveLength(1)
    expect(s.epilogue.join(' ')).toContain('It went well.')
  })
})

describe('B6: no repeats until every eligible card is used', () => {
  it('draws each eligible event once before any repeats', () => {
    const s = baseState(7)
    s.turn = 3
    const drawn: string[] = []
    for (let i = 0; i < 40; i++) {
      s.turn++
      const before = structuredClone(s)
      pickNext(s)
      const c = s.current
      if (c?.kind !== 'event') continue
      if (drawn.includes(c.templateId)) {
        const unused = eligibleEvents(before).filter((id) => before.seen[id] === undefined)
        const castable = unused.filter((id) => instantiate(structuredClone(before), id))
        expect(castable, `${c.templateId} repeated at turn ${s.turn}`).toEqual([])
      }
      drawn.push(c.templateId)
    }
  })
})

describe('C7: expectation and the goal', () => {
  it('never lets expectation reach the goal', () => {
    expect(EXPECT_CAP).toBeLessThanOrEqual(RENOWN_GOAL - 10)
    const s = baseState(1)
    raiseExpectation(s, 500)
    gainRenown(s, 400)
    expect(s.expectation).toBe(EXPECT_CAP)
  })

  it('stops creeping at the cap', () => {
    const s = wing(1, ['winchester', 'winchester', 'winchester'])
    s.turn = 60
    s.expectation = EXPECT_CAP - 0.1
    s.renown = EXPECT_CAP + 5
    s.result = { title: '', text: '', changes: [] }
    s.phase = 'result'
    continueTurn(s)
    expect(s.expectation).toBe(EXPECT_CAP)
  })

  it('promotes on reaching the goal', () => {
    const s = baseState(1)
    s.turn = 30
    s.renown = RENOWN_GOAL
    s.expectation = EXPECT_CAP
    checkEnding(s)
    expect(s.ending).toBe('promoted')
  })
})

describe('C8: standing in words', () => {
  it('reads from secure to patience nearly spent', () => {
    const s = baseState(1)
    s.turn = 30
    const read = (renown: number, expectation: number, underFor = 0) => {
      s.renown = renown
      s.expectation = expectation
      s.underFor = underFor
      return standingRead(s).word
    }
    expect(read(30, 10)).toBe('secure')
    expect(read(18, 10)).toBe('comfortable')
    expect(read(12, 10)).toBe('watched')
    expect(read(9, 10)).toBe('in danger')
    expect(read(9, 10, 3)).toBe('patience nearly spent')
    expect(read(0, 20)).toBe('patience nearly spent')
  })
})

function toScripted(seed: number, sponsor: 'edmund' | 'harriet' | 'reeve'): GameState {
  const s = newMission(seed)
  choose(s, sponsor)
  continueTurn(s)
  return s
}

function playList(s: GameState): void {
  while (s.phase === 'list') {
    const stage = s.list!.stage
    if (stage === 'player') {
      const friend = s.figures.find((f) => callPreview(s, f.id).available)
      if (friend) listCall(s, friend.id)
      else listHold(s)
    } else if (stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
    else listAdvance(s)
  }
}

function toNextList(s: GameState, candidate: string): void {
  s.turn = s.nextList.onTurn - 1
  s.phase = 'result'
  s.result = { title: '', text: '', changes: [] }
  s.queue = []
  continueTurn(s)
  putForward(s, candidate)
}

describe('D9: the field persists', () => {
  it('never brings back a winner, keeps each commander’s candidate by name, and never reuses a name', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = toScripted(seed, 'edmund')
      playList(s)
      const winners1 = s.field.filter((e) => e.won).map((e) => e.name)
      expect(winners1.length).toBe(2)
      const fane1 = s.field.find((e) => e.backer === 'Captain Fane' && !e.won)
      toNextList(s, 'harriet')
      const names2 = s.list!.candidates.map((c) => c.name)
      for (const w of winners1) expect(names2).not.toContain(w)
      const fane2 = s.list!.candidates.find((c) => c.backer === 'Captain Fane')!
      if (fane1) expect(fane2.name).toBe(fane1.name)
      playList(s)
      const pike2 = s.field.find((e) => e.backer === 'Captain Pike' && !e.won)
      toNextList(s, eligibleOf(s))
      const names3 = s.list!.candidates.map((c) => c.name)
      for (const w of s.field.filter((e) => e.won).map((e) => e.name)) expect(names3).not.toContain(w)
      if (pike2) expect(s.list!.candidates.find((c) => c.backer === 'Captain Pike')!.name).toBe(pike2.name)
      expect(new Set(s.field.map((e) => e.name)).size).toBe(s.field.length)
    }
  })
})

function eligibleOf(s: GameState): string {
  return s.officers.find((o) => o.status === 'serving' && o.rank !== 'captain' && o.heldForDragonId === null)!.id
}

describe('D10: a quiet round', () => {
  it('goes straight to the player instead of re-showing the last remark', () => {
    const s = toScripted(1, 'edmund')
    playList(s)
    toNextList(s, 'harriet')
    const l = s.list!
    for (const c of l.candidates) c.lifts = c.lifts.map(() => 0)
    for (const f of s.figures) if (f.tier < 0) f.tier = 0
    while (l.stage === 'room') listAdvance(s)
    const heard = l.moves.length
    listHold(s)
    expect(l.round).toBe(2)
    expect(l.stage).toBe('player')
    expect(l.moves.length).toBe(heard)
  })
})

describe('D11: remarks respect the facts', () => {
  it('never says a merit candidate has relations, and names a recorded grievance', () => {
    const s = newMission(1)
    choose(s, 'reeve')
    figure(s, 'cray').tier = -3
    figure(s, 'pike').tier = -1
    figure(s, 'pike').memory.push('you would not fly the Hamburg Box for him')
    continueTurn(s)
    const lines: string[] = []
    while (s.phase === 'list') {
      const l = s.list!
      if (l.stage === 'done') lines.push(...l.moves.filter((m) => m.delta < 0 && m.candidateId === 'reeve').map((m) => m.text))
      if (l.stage === 'player') {
        const friend = s.figures.find((f) => callPreview(s, f.id).available)
        if (friend) listCall(s, friend.id)
        else listHold(s)
      } else if (l.stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
      else listAdvance(s)
    }
    expect(lines).toContain('Captain Pike has not forgotten that you would not fly the Hamburg Box for him, and makes sure the board does not either.')
    expect(lines.filter((t) => t.includes('Admiral Cray')).length).toBe(3)
    expect(new Set(lines).size).toBe(lines.length)
    expect(lines.some((t) => /relations/.test(t))).toBe(false)
  })

  it('never has a figure speak against their own kin', () => {
    const s = newMission(1)
    choose(s, 'edmund')
    figure(s, 'barham').tier = -3
    figure(s, 'cray').tier = 1
    continueTurn(s)
    const moves: { who: string; delta: number }[] = []
    while (s.phase === 'list') {
      const l = s.list!
      if (l.stage === 'done') moves.push(...l.moves)
      if (l.stage === 'player') {
        const friend = s.figures.find((f) => callPreview(s, f.id).available)
        if (friend) listCall(s, friend.id)
        else listHold(s)
      } else if (l.stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
      else listAdvance(s)
    }
    expect(moves.filter((m) => m.who === 'Lord Barham')).toEqual([])
  })

  it('never has a figure speak for you and for a rival in the same round', () => {
    const s = toScripted(1, 'edmund')
    playList(s)
    figure(s, 'fane').tier = 2
    toNextList(s, 'harriet')
    const l = s.list!
    const fane = l.candidates.find((c) => c.backer === 'Captain Fane')!
    fane.lifts = [0, 2, 0]
    l.pending = l.pending.filter((m) => m.candidateId !== fane.id)
    while (l.stage === 'room') listAdvance(s)
    expect(callPreview(s, 'fane').available).toBe(true)
    listHold(s)
    while (l.stage === 'room') listAdvance(s)
    expect(callPreview(s, 'fane')).toMatchObject({ available: false, note: 'Has spoken for his own candidate this round' })
    expect(figureRead(s, 'fane').atList).toContain('Has spoken for his own candidate this round')
    expect(figureRead(s, 'fane').atList).not.toContain('Speaks for +4')
  })

  it('lets a +3 rival speak for you in round 1 without also pushing their own candidate', () => {
    const s = toScripted(1, 'edmund')
    playList(s)
    figure(s, 'pike').tier = 3
    toNextList(s, 'harriet')
    const l = s.list!
    const pike = l.candidates.find((c) => c.backer === 'Captain Pike')!
    const round1 = l.pending.filter((m) => m.who === 'Captain Pike')
    expect(round1.every((m) => m.candidateId !== pike.id)).toBe(true)
    expect(round1.some((m) => m.candidateId === 'harriet')).toBe(true)
  })
})

describe('D12: kin is free once a list', () => {
  it('charges a +1 for their kin on the second call', () => {
    const s = toScripted(1, 'edmund')
    figure(s, 'barham').strained = false
    while (s.list!.stage === 'room') listAdvance(s)
    expect(callPreview(s, 'barham')).toMatchObject({ lift: CALL_LIFT[1] + KIN_BONUS, after: 1 })
    expect(callPreview(s, 'barham').note).toBe('For his own kin: speaks for +3, free once this list')
    listCall(s, 'barham')
    expect(figure(s, 'barham').strained).toBe(false)
    while (s.list!.stage === 'room') listAdvance(s)
    expect(callPreview(s, 'barham')).toMatchObject({ lift: CALL_LIFT[1] + KIN_BONUS, after: 1, available: true })
    expect(callPreview(s, 'barham').note).toBe('Speaks once for +3; a second time and he slips to 0')
    listCall(s, 'barham')
    expect(figure(s, 'barham').strained).toBe(true)
  })
})

describe('D13: what each person will do', () => {
  it('gives the spec’s meaning and the list numbers for every standing', () => {
    const s = baseState(1)
    const f = figure(s, 'wexford')
    const at = (tier: number, strained = false) => {
      f.tier = tier as typeof f.tier
      f.strained = strained
      return figureRead(s, 'wexford')
    }
    expect(at(3)).toEqual({
      meaning: 'Ride or die. There for you no matter what.',
      atList: 'Speaks for you unasked in round 1, +6. Ride or die: speaks for +6 at no cost, twice a list.',
    })
    expect(at(2).atList).toBe('Speaks for +4 at no cost; a second call at this list drops her to +1.')
    expect(at(1).atList).toBe('Speaks once for +2; a second time and she slips to 0.')
    expect(at(1, true).atList).toBe('Speaks for +2, then slips to 0: asked once already.')
    expect(at(0)).toEqual({
      meaning: 'Owes you nothing and gives you nothing.',
      atList: 'Owes you nothing: will neither speak for you nor against you.',
    })
    expect(at(-1).atList).toBe('Speaks against you in round 1: −1.')
    expect(at(-2)).toEqual({
      meaning: 'Goes out of her way to see you disappointed.',
      atList: 'Speaks against you in rounds 1 and 2: −1 each.',
    })
    expect(at(-3).atList).toBe('Speaks against you in every round: −1 each.')
  })

  it('mentions kin in the wing', () => {
    const s = baseState(1)
    expect(figureRead(s, 'barham').atList).toContain('If you put forward Edmund Barham: +1 more, and the first call each list is free')
  })

  it('agrees with callPreview at a list', () => {
    const s = toScripted(2, 'reeve')
    while (s.list!.stage === 'room') listAdvance(s)
    for (const f of s.figures) {
      const p = callPreview(s, f.id)
      expect(figureRead(s, f.id).atList).toContain(p.note)
    }
  })
})

describe('D14: breeds', () => {
  it('explains each breed and its power', () => {
    const views = (['winchester', 'greyling', 'greyCopper', 'yellowReaper'] as Breed[]).map(breedView)
    expect(views.map((v) => v.role)).toEqual(['courier', 'flank skirmisher', 'middleweight fighter', 'backbone'])
    expect(views.map((v) => v.power)).toEqual([POWER.winchester, POWER.greyling, POWER.greyCopper, POWER.yellowReaper])
    for (const v of views) expect(v.note).toMatch(/Power/)
    expect(views[0].note).toMatch(/power 2/)
  })

  it('lets power show in the odds', () => {
    const s = wing(1, ['winchester', 'greyling', 'greyCopper', 'yellowReaper'])
    const odds = s.dragons.map((d) => orderOdds(s, 'p-grave', [d.id], null).success)
    for (let i = 1; i < odds.length; i++) expect(odds[i]).toBeGreaterThan(odds[i - 1])
    expect(odds[3] - odds[0]).toBeGreaterThanOrEqual(0.2)
  })
})

describe('D15: rows in reach', () => {
  it('counts the rows that will get an egg', () => {
    const s = toScripted(1, 'edmund')
    expect(listStanding(s).rowsInReach).toBe(3)
  })
})

describe('E16: extreme standings surface in ordinary turns', () => {
  const extreme: EventTemplate = {
    id: 'x-extreme',
    category: 'society',
    title: 'Spite',
    body: 'Fane at his worst.',
    when: (s) => figure(s, 'fane').tier <= -2,
    options: [
      { id: 'a', label: 'A', effects: [{ t: 'renown', by: 1 }], result: 'a' },
      { id: 'b', label: 'B', effects: [], result: 'b' },
    ],
  }
  beforeAll(() => {
    EVENTS[extreme.id] = extreme
    return () => {
      delete EVENTS[extreme.id]
    }
  })

  it('weights an event that needs an extreme standing', () => {
    const s = baseState(1)
    figure(s, 'fane').tier = -2
    expect(eventWeight(s, extreme)).toBe(EXTREME_WEIGHT)
    expect(eventWeight(s, EVENTS['quiet'])).toBe(1)
    figure(s, 'fane').tier = -1
    expect(eligibleEvents(s)).not.toContain(extreme.id)
  })
})

describe('F17: dragon status and the next list', () => {
  it('reads home, away and mending, and the turns to the list', () => {
    const s = wing(1, ['winchester', 'winchester', 'winchester'])
    s.dragons[1].awayUntil = 13
    s.dragons[2].mendingUntil = 12
    expect(dragonStatus(s, 'd1')).toEqual({ state: 'home', until: null })
    expect(dragonStatus(s, 'd2')).toEqual({ state: 'away', until: 13 })
    expect(dragonStatus(s, 'd3')).toEqual({ state: 'mending', until: 12 })
    expect(turnsToList(s)).toBe(30)
    s.nextList.onTurn = 9999
    expect(turnsToList(s)).toBeNull()
  })
})

describe('F18: coin', () => {
  it('pays less coin for any order than a list gift costs', () => {
    for (const c of ORDER_COIN) expect(c).toBeLessThan(GIFT_COST)
  })
})

describe('F19: an account of each ending', () => {
  it('names the wing, who stood where, and who was lost', () => {
    const s = wing(1, ['winchester', 'greyCopper'])
    figure(s, 'barham').tier = 3
    figure(s, 'fane').tier = -2
    officer(s, 'pell').status = 'dead'
    s.lostDragons.push('Fulgor the Winchester')
    s.turn = 40
    s.renown = 0
    s.expectation = 20
    s.underFor = 10
    checkEnding(s)
    expect(s.ending).toBe('relieved')
    const text = s.epilogue.join(' ')
    expect(text).toMatch(/relieved of command/)
    expect(text).toContain('d1, a Winchester under Edmund Barham')
    expect(text).toContain('Lord Barham (+3)')
    expect(text).toContain('Captain Fane (-2)')
    expect(text).toContain('Jem Pell, killed')
    expect(text).toContain('Fulgor the Winchester, lost')
  })
})
