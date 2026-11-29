import { describe, expect, it } from 'vitest'
import { CALL_LIFT, GIFT_COST, KIN_BONUS, MAX_DRAGONS, SPEAK_COST, SPEAK_LIFT } from '../src/game/balance'
import { choose } from '../src/game/events'
import { LAST_LIST, LAST_LIST_WON, stoodKey } from '../src/game/flags'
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
  openList,
} from '../src/game/list'
import { eligibleCandidates, figure, officer } from '../src/game/state'
import { continueTurn, newMission, putForward } from '../src/game/turn'
import type { GameState, Tier } from '../src/game/types'

const PATRON_FOR = { edmund: 'barham', harriet: 'ashcombe', reeve: 'barham' } as const
type Sponsor = keyof typeof PATRON_FOR

function toScripted(seed: number, sponsor: Sponsor, before?: (s: GameState) => void): GameState {
  const s = newMission(seed)
  choose(s, sponsor)
  before?.(s)
  continueTurn(s)
  expect(s.phase).toBe('list')
  return s
}

function runRoom(s: GameState): void {
  while (s.list!.stage === 'room') listAdvance(s)
}

function finish(s: GameState): void {
  while (s.phase === 'list') {
    const stage = s.list!.stage
    if (stage === 'player') listHold(s)
    else if (stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
    else listAdvance(s)
  }
}

const player = (s: GameState) => s.list!.candidates.find((c) => c.isPlayer)!

function toLaterList(seed: number, candidate: string, before?: (s: GameState) => void): GameState {
  const s = toScripted(seed, 'edmund')
  runRoom(s)
  listCall(s, 'barham')
  finish(s)
  s.turn = s.nextList.onTurn - 1
  before?.(s)
  continueTurn(s)
  expect(s.current).toEqual({ kind: 'putForward' })
  putForward(s, candidate)
  return s
}

describe('the scripted first list', () => {
  it('ends with a Winchester for 200 seeds, every sponsorship and any round of calling', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const sponsor of Object.keys(PATRON_FOR) as Sponsor[]) {
        const callIn = 1 + (seed % 3)
        const s = toScripted(seed, sponsor)
        expect(listStanding(s).position).toBe(5)
        for (let round = 1; round <= 3; round++) {
          runRoom(s)
          if (round === 1) expect(listStanding(s).position).toBe(6)
          if (round === callIn) listCall(s, PATRON_FOR[sponsor])
          else listHold(s)
        }
        finish(s)
        expect(s.phase).toBe('result')
        expect(s.dragons).toHaveLength(1)
        expect(s.dragons[0].breed).toBe('winchester')
        expect(s.dragons[0].captainId).toBe(sponsor)
      }
    }
  })

  it('wins the Winchester whatever the field when the patron is called every round', () => {
    for (const sponsor of Object.keys(PATRON_FOR) as Sponsor[]) {
      const s = toScripted(3, sponsor)
      for (let round = 1; round <= 3; round++) {
        runRoom(s)
        if (callPreview(s, PATRON_FOR[sponsor]).available) listCall(s, PATRON_FOR[sponsor])
        else listHold(s)
      }
      finish(s)
      expect(s.dragons[0].breed).toBe('winchester')
    }
  })

  it('offers only the call in the last round if no one has been called', () => {
    const s = toScripted(1, 'reeve')
    runRoom(s)
    listHold(s)
    runRoom(s)
    listHold(s)
    runRoom(s)
    for (const p of [holdPreview(s), speakPreview(s), giftPreview(s)]) {
      expect(p.available).toBe(false)
      expect(p.note).toBe('You have one friend in this room')
    }
    expect(() => listHold(s)).toThrow()
    expect(callPreview(s, 'barham').available).toBe(true)
    listCall(s, 'barham')
    finish(s)
    expect(s.dragons[0].breed).toBe('winchester')
    expect(s.result!.text).toMatch(/one friend/i)
  })
})

describe('calling on people', () => {
  it('previews a fresh +1 and a strained +1 plainly', () => {
    const s = toScripted(1, 'reeve', (x) => (figure(x, 'barham').strained = false))
    runRoom(s)
    const fresh = callPreview(s, 'barham')
    expect(fresh).toMatchObject({ lift: CALL_LIFT[1], after: 1, available: true })
    expect(fresh.note).toBe('Speaks once for +2; a second time and he slips to 0')
    figure(s, 'barham').strained = true
    const strained = callPreview(s, 'barham')
    expect(strained).toMatchObject({ lift: CALL_LIFT[1], after: 0, available: true })
    expect(strained.note).toBe('Speaks for +2, then slips to 0: asked once already')
  })

  it('applies exactly what the preview said', () => {
    for (const strained of [false, true]) {
      const s = toScripted(2, 'reeve', (x) => (figure(x, 'barham').strained = strained))
      runRoom(s)
      const p = callPreview(s, 'barham')
      const before = player(s).score
      listCall(s, 'barham')
      expect(player(s).score - before).toBe(p.lift)
      expect(figure(s, 'barham').tier).toBe(p.after)
    }
  })

  it('gives a kin candidate the kin bonus', () => {
    const s = toScripted(1, 'edmund')
    runRoom(s)
    expect(callPreview(s, 'barham').lift).toBe(CALL_LIFT[1] + KIN_BONUS)
    const before = player(s).score
    listCall(s, 'barham')
    expect(player(s).score - before).toBe(CALL_LIFT[1] + KIN_BONUS)
    expect(figure(s, 'barham').tier).toBe(1)
  })

  it('drops a +2 to +1 when called twice in one list', () => {
    const s = toScripted(1, 'reeve', (x) => (figure(x, 'wexford').tier = 2))
    runRoom(s)
    expect(callPreview(s, 'wexford')).toMatchObject({ lift: CALL_LIFT[2], after: 2 })
    listCall(s, 'wexford')
    runRoom(s)
    expect(callPreview(s, 'wexford')).toMatchObject({ lift: CALL_LIFT[2], after: 1 })
    listCall(s, 'wexford')
    expect(figure(s, 'wexford').tier).toBe(1)
    runRoom(s)
    expect(callPreview(s, 'wexford').available).toBe(false)
    expect(() => listCall(s, 'wexford')).toThrow()
  })

  it('has a +3 speak unasked in the first round only', () => {
    const s = toScripted(1, 'reeve', (x) => (figure(x, 'wexford').tier = 3))
    const moves = collected(s)
    expect(moves.filter((m) => m.who === 'Mrs Wexford').map((m) => [m.round, m.delta])).toEqual([[1, CALL_LIFT[3]]])
  })

  it('has a −2 push one point in each of rounds 1 and 2', () => {
    const s = toScripted(1, 'reeve', (x) => (figure(x, 'cray').tier = -2))
    const moves = collected(s)
    expect(moves.filter((m) => m.who === 'Admiral Cray').map((m) => [m.round, m.delta])).toEqual([
      [1, -1],
      [2, -1],
    ])
  })

  it('will not call a figure at 0 or below', () => {
    const s = toScripted(1, 'reeve')
    runRoom(s)
    for (const id of ['pike', 'fane', 'ashcombe']) {
      expect(callPreview(s, id).available).toBe(false)
      expect(callPreview(s, id).note).not.toBe('')
      expect(() => listCall(s, id)).toThrow()
    }
  })

  it('speaking costs renown and giving costs coin, once each', () => {
    const s = toScripted(1, 'reeve', (x) => {
      x.renown = SPEAK_COST
      x.coin = GIFT_COST
    })
    runRoom(s)
    expect(speakPreview(s)).toMatchObject({ available: true, lift: SPEAK_LIFT })
    const before = player(s).score
    listSpeak(s)
    expect(player(s).score - before).toBe(SPEAK_LIFT)
    expect(s.renown).toBe(0)
    runRoom(s)
    expect(speakPreview(s).available).toBe(false)
    expect(() => listSpeak(s)).toThrow()
    listGift(s)
    expect(s.coin).toBe(0)
    runRoom(s)
    expect(giftPreview(s).available).toBe(false)
    expect(() => listGift(s)).toThrow()
  })

  it('will not let you speak without the renown or give without the coin', () => {
    const s = toScripted(1, 'reeve')
    runRoom(s)
    expect(speakPreview(s).available).toBe(false)
    expect(giftPreview(s).available).toBe(false)
    expect(() => listSpeak(s)).toThrow()
    expect(() => listGift(s)).toThrow()
  })
})

function collected(s: GameState) {
  const moves = []
  while (s.phase === 'list') {
    const stage = s.list!.stage
    if (stage === 'done') moves.push(...s.list!.moves)
    if (stage === 'player') {
      const friend = s.figures.find((f) => callPreview(s, f.id).available)
      if (s.list!.round === s.list!.rounds && !holdPreview(s).available && friend) listCall(s, friend.id)
      else listHold(s)
    } else if (stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
    else listAdvance(s)
  }
  return moves
}

describe('after a list', () => {
  it('winning adds a dragon with the candidate as captain and juniors join', () => {
    const s = toScripted(5, 'harriet')
    const officers = s.officers.length
    runRoom(s)
    listCall(s, 'ashcombe')
    finish(s)
    const d = s.dragons[0]
    expect(d.captainId).toBe('harriet')
    expect(officer(s, 'harriet').rank).toBe('captain')
    expect(s.listEdge).toBe(0)
    const juniors = s.officers.slice(officers)
    expect(juniors.length).toBeGreaterThanOrEqual(1)
    expect(juniors.length).toBeLessThanOrEqual(2)
    for (const j of juniors) {
      expect(j.rank).toBe('ensign')
      expect(j.skill).toBeGreaterThanOrEqual(2)
      expect(j.skill).toBeLessThanOrEqual(4)
    }
    expect(new Set(s.officers.map((o) => o.id)).size).toBe(s.officers.length)
    expect(s.list).toBeNull()
    expect(s.candidateId).toBeNull()
    expect(s.result!.changes.some((c) => c.label === d.name)).toBe(true)
    expect(s.chronicle.at(-1)).toMatch(/Winchester/)
    expect(s.nextList.number).toBe(2)
  })

  it('the account names who spoke for and against and what the call cost', () => {
    const s = toScripted(5, 'reeve')
    runRoom(s)
    listCall(s, 'barham')
    finish(s)
    const text = s.result!.text
    expect(text).toMatch(/Lord Barham/)
    expect(text).toMatch(/Captain Fane/)
    expect(text).toMatch(/Lady Ashcombe/)
    expect(s.result!.changes.some((c) => c.label === 'Lord Barham' && c.tone === 'bad')).toBe(true)
  })

  it('losing raises the edge and keeps the rank', () => {
    const s = toLaterList(7, 'reeve', (x) => {
      for (const f of x.figures) f.tier = -3 as Tier
    })
    finish(s)
    expect(s.listEdge).toBe(1)
    expect(officer(s, 'reeve').rank).toBe('lieutenant')
    expect(s.dragons).toHaveLength(1)
    expect(s.nextList.number).toBe(3)
  })

  it('flags who stood at the list and how it went, for content to read', () => {
    const s = toLaterList(8, 'reeve', (x) => (officer(x, 'reeve').record = 100))
    finish(s)
    expect(s.flags[stoodKey(2, 'reeve')]).toBe(1)
    expect(s.flags[stoodKey(2, 'harriet')]).toBeUndefined()
    expect(s.flags[LAST_LIST]).toBe(2)
    expect(s.flags[LAST_LIST_WON]).toBe(1)
  })

  it('stops for the player to choose when more than one egg is left at their turn', () => {
    const s = toLaterList(8, 'reeve', (x) => (officer(x, 'reeve').record = 100))
    finish2(s)
    expect(s.list!.stage).toBe('claim')
    expect(listStanding(s).inReach).toBe(true)
    const eggs = listStanding(s).eggsLeft
    expect(eggs.length).toBeGreaterThan(1)
    const want = eggs[eggs.length - 1]
    listClaim(s, want)
    finish(s)
    expect(s.dragons.at(-1)!.breed).toBe(want)
  })

  it('closes the lists once the wing is full', () => {
    const s = toLaterList(9, 'reeve', (x) => {
      officer(x, 'reeve').record = 100
      while (x.dragons.length < MAX_DRAGONS - 1) x.dragons.push({ ...x.dragons[0], id: `x${x.dragons.length}` })
    })
    finish(s)
    expect(s.dragons).toHaveLength(MAX_DRAGONS)
    expect(s.nextList.onTurn).toBe(9999)
  })

  it('a held officer loses loyalty when the list runs without them', () => {
    const s = toLaterList(10, 'reeve', (x) => (officer(x, 'pell').heldForDragonId = x.dragons[0].id))
    finish(s)
    expect(officer(s, 'pell').loyalty).toBe(0)
  })

  it('with no eligible officer the list passes with a report', () => {
    const s = toScripted(1, 'edmund')
    runRoom(s)
    listCall(s, 'barham')
    finish(s)
    for (const o of s.officers) if (o.rank !== 'captain') o.status = 'gone'
    s.turn = s.nextList.onTurn - 1
    continueTurn(s)
    expect(eligibleCandidates(s)).toEqual([])
    putForward(s, null)
    expect(s.result!.text).toMatch(/no officer/i)
  })

  it('an officer away as a rider cannot be put forward, and alone leaves the list to pass', () => {
    const s = toScripted(11, 'edmund')
    runRoom(s)
    listCall(s, 'barham')
    finish(s)
    s.turn = s.nextList.onTurn - 1
    s.active.push({ templateId: 'despatch', askerId: null, dragonIds: [], riderId: 'reeve', returnsOn: s.turn + 9 })
    continueTurn(s)
    expect(eligibleCandidates(s).map((o) => o.id)).not.toContain('reeve')
    expect(() => putForward(s, 'reeve')).toThrow()
    for (const o of s.officers) if (o.rank !== 'captain' && o.id !== 'reeve') o.status = 'gone'
    expect(eligibleCandidates(s)).toEqual([])
    putForward(s, null)
    expect(s.result!.text).toMatch(/no officer.*away on an order/i)
  })

  it('refuses to open a list for a candidate who has since ridden out', () => {
    const s = toScripted(11, 'edmund')
    runRoom(s)
    listCall(s, 'barham')
    finish(s)
    s.candidateId = 'reeve'
    s.active.push({ templateId: 'despatch', askerId: null, dragonIds: [], riderId: 'reeve', returnsOn: s.turn + 9 })
    expect(() => openList(s)).toThrow(/cannot stand/)
  })
})

function finish2(s: GameState): void {
  while (s.phase === 'list' && s.list!.stage !== 'claim') {
    if (s.list!.stage === 'player') listHold(s)
    else listAdvance(s)
  }
}

describe('the room', () => {
  it('names who spoke and why for every move', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const moves = collected(toLaterList(seed, 'harriet'))
      expect(moves.length).toBeGreaterThan(0)
      for (const m of moves) {
        expect(m.who.length).toBeGreaterThan(0)
        expect(m.text.length).toBeGreaterThan(0)
      }
    }
  })

  it('applies one move per advance and sorts the field by score', () => {
    const s = toLaterList(4, 'harriet')
    while (s.list!.stage === 'room' && s.list!.pending.length > 0) {
      const n = s.list!.moves.length
      listAdvance(s)
      expect(s.list!.moves.length).toBe(n + 1)
      const scores = s.list!.candidates.map((c) => c.score)
      expect([...scores].sort((a, b) => b - a)).toEqual(scores)
    }
    listAdvance(s)
    expect(s.list!.stage).toBe('player')
  })

  it('a list in progress survives JSON and continues identically', () => {
    const s = toLaterList(12, 'harriet', (x) => (figure(x, 'wexford').tier = 2))
    listAdvance(s)
    const copy: GameState = JSON.parse(JSON.stringify(s))
    expect(copy).toEqual(s)
    for (const x of [s, copy]) {
      runRoom(x)
      listCall(x, 'wexford')
      finish(x)
    }
    expect(copy).toEqual(s)
  })

  it('survives JSON at every stage of a list and continues identically', () => {
    const step = (x: GameState) => {
      const stage = x.list!.stage
      if (stage === 'player') {
        const f = x.figures.find((g) => callPreview(x, g.id).available)
        if (f) listCall(x, f.id)
        else listHold(x)
      } else if (stage === 'claim') listClaim(x, listStanding(x).eggsLeft.at(-1)!)
      else listAdvance(x)
    }
    const seen = new Set<string>()
    for (const [seed, record] of [[8, 100], [12, 0]]) {
      const s = toLaterList(seed, 'reeve', (x) => {
        officer(x, 'reeve').record = record
        figure(x, 'wexford').tier = 2
      })
      while (s.phase === 'list') {
        seen.add(s.list!.stage)
        const copy: GameState = JSON.parse(JSON.stringify(s))
        expect(copy).toEqual(s)
        const a = structuredClone(s)
        while (a.phase === 'list') step(a)
        while (copy.phase === 'list') step(copy)
        continueTurn(a)
        continueTurn(copy)
        expect(copy).toEqual(a)
        step(s)
      }
    }
    expect([...seen].sort()).toEqual(['claim', 'done', 'hatch', 'player', 'room'])
  })

  it('refuses moves out of turn', () => {
    const s = toScripted(1, 'edmund')
    expect(() => listHold(s)).toThrow()
    expect(() => listCall(s, 'barham')).toThrow()
    expect(() => listClaim(s, 'winchester')).toThrow()
  })
})
