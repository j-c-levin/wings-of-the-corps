import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DRAGON_CREEP, EGGS_BY_LIST, EXPECT_CREEP, EXPECT_CREEP_FROM, LIST_TURNS, MAX_DRAGONS } from '../src/game/balance'
import { choose, currentView } from '../src/game/events'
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
  openList,
  speakPreview,
} from '../src/game/list'
import { ORDERS, acceptOrder, declineOrder, orderView } from '../src/game/orders'
import { eligibleCandidates, officer, scheduleNextList, standingRead } from '../src/game/state'
import { continueTurn, creep, newMission, putForward } from '../src/game/turn'
import type { GameState } from '../src/game/types'

vi.mock('../src/game/list', async () => {
  const { officer, scheduleNextList } =
    await vi.importActual<typeof import('../src/game/state')>('../src/game/state')
  const actual = await vi.importActual<typeof import('../src/game/list')>('../src/game/list')
  return {
    ...actual,
    openList: vi.fn((s: GameState) => {
      if (s.candidateId) {
        officer(s, s.candidateId).rank = 'captain'
        s.dragons.push({
          id: `d${s.nextList.number}`,
          name: `Dragon ${s.nextList.number}`,
          breed: s.nextList.eggs[s.nextList.eggs.length - 1],
          captainId: s.candidateId,
          temper: 'proud',
          awayUntil: null,
          mendingUntil: null,
        })
      }
      s.candidateId = null
      scheduleNextList(s)
      s.phase = 'result'
      s.result = { title: 'The list', text: 'Stub.', changes: [] }
    }),
  }
})

function afterFirstList(seed = 1): GameState {
  const s = newMission(seed)
  choose(s, 'reeve')
  continueTurn(s)
  return s
}

describe('the opening', () => {
  it('goes straight from the sponsorship to the scripted list', () => {
    const s = newMission(1)
    choose(s, 'edmund')
    expect(s.phase).toBe('result')
    vi.mocked(openList).mockClear()
    continueTurn(s)
    expect(s.turn).toBe(LIST_TURNS[0])
    expect(openList).toHaveBeenCalledTimes(1)
    expect(s.dragons[0].captainId).toBe('edmund')
    expect(s.nextList.number).toBe(2)
  })
})

describe('continueTurn', () => {
  it('refuses to run outside the result phase', () => {
    expect(() => continueTurn(newMission(1))).toThrow()
  })

  it('clears the result and fills reports with what came back', () => {
    const s = afterFirstList()
    s.current = { kind: 'order', templateId: Object.values(ORDERS).find((o) => o.dragons === 1)!.id, askerId: null }
    s.phase = 'event'
    acceptOrder(s, [s.dragons[0].id], null)
    expect(s.result).not.toBeNull()
    s.turn = s.active[0].returnsOn - 1
    continueTurn(s)
    expect(s.result).toBeNull()
    expect(s.reports).toHaveLength(1)
    s.phase = 'result'
    continueTurn(s)
    expect(s.reports).toEqual([])
  })

  it('fires a due queued event ahead of the deck', () => {
    const s = afterFirstList()
    s.queue.push({ event: 'quiet', onTurn: s.turn + 1, slots: { patron: 'wexford' } })
    continueTurn(s)
    expect(s.current).toEqual({ kind: 'event', templateId: 'quiet', slots: { patron: 'wexford' } })
    expect(s.queue).toEqual([])
  })

  it('creeps expectation from the set turn', () => {
    const s = afterFirstList()
    s.renown = 50
    s.turn = EXPECT_CREEP_FROM - 2
    continueTurn(s)
    expect(s.expectation).toBe(0)
    s.phase = 'result'
    continueTurn(s)
    expect(s.expectation).toBeCloseTo(EXPECT_CREEP)
  })

  it('creeps a little faster for each dragon held, and not with time', () => {
    const s = afterFirstList()
    s.renown = 40
    s.turn = 30
    s.expectation = 0
    continueTurn(s)
    expect(s.expectation).toBeCloseTo(EXPECT_CREEP)
    expect(creep(s)).toBeCloseTo(EXPECT_CREEP)
    s.turn = 70
    expect(creep(s)).toBeCloseTo(EXPECT_CREEP)
    s.dragons.push({ ...s.dragons[0], id: 'd2' }, { ...s.dragons[0], id: 'd3' })
    expect(creep(s)).toBeCloseTo(EXPECT_CREEP * (1 + DRAGON_CREEP * (MAX_DRAGONS - 1)))
  })

  it('ends with the wing lost when the last dragon is gone after the first list', () => {
    const s = afterFirstList()
    s.dragons = []
    continueTurn(s)
    expect(s.ending).toBe('wing-lost')
    expect(s.phase).toBe('ended')
    expect(s.current).toBeNull()
  })

  it('asks whom to put forward at a later list', () => {
    const s = afterFirstList()
    s.turn = s.nextList.onTurn - 1
    continueTurn(s)
    expect(s.current).toEqual({ kind: 'putForward' })
    expect(s.phase).toBe('event')
  })
})

describe('putForward', () => {
  function atList(): GameState {
    const s = afterFirstList()
    s.turn = s.nextList.onTurn
    s.current = { kind: 'putForward' }
    s.phase = 'event'
    return s
  }

  it('opens the list with the chosen officer', () => {
    const s = atList()
    vi.mocked(openList).mockClear()
    putForward(s, 'harriet')
    expect(openList).toHaveBeenCalledTimes(1)
    expect(officer(s, 'harriet').rank).toBe('captain')
  })

  it('refuses an officer who is held, a captain or unknown', () => {
    const s = atList()
    officer(s, 'pell').heldForDragonId = s.dragons[0].id
    expect(() => putForward(s, 'pell')).toThrow()
    expect(() => putForward(s, 'reeve')).toThrow()
    expect(() => putForward(s, 'nobody')).toThrow()
  })

  it('leaves the list waiting if it fails to open', () => {
    const s = atList()
    vi.mocked(openList).mockImplementationOnce(() => {
      throw new Error('boom')
    })
    expect(() => putForward(s, 'harriet')).toThrow('boom')
    expect(s.candidateId).toBeNull()
    expect(s.current).toEqual({ kind: 'putForward' })
    expect(s.phase).toBe('event')
  })

  it('a held officer loses loyalty when the list passes without you', () => {
    const s = atList()
    officer(s, 'pell').heldForDragonId = s.dragons[0].id
    const before = officer(s, 'pell').loyalty
    putForward(s, null)
    expect(officer(s, 'pell').loyalty).toBe(before - 1)
    expect(officer(s, 'marsh').loyalty).toBe(1)
    expect(s.result?.changes.some((c) => c.label === 'Jem Pell' && c.tone === 'bad')).toBe(true)
  })

  it('standing aside lets the list pass with an account', () => {
    const s = atList()
    const number = s.nextList.number
    putForward(s, null)
    expect(s.phase).toBe('result')
    expect(s.result?.text).toMatch(/stood aside/i)
    expect(s.nextList.number).toBe(number + 1)
    expect(s.nextList.onTurn).toBeGreaterThan(s.turn)
  })

  it('with no one eligible the list passes and says why', () => {
    const s = atList()
    for (const o of s.officers) if (o.rank !== 'captain') o.status = 'gone'
    expect(eligibleCandidates(s)).toEqual([])
    putForward(s, null)
    expect(s.result?.text).toMatch(/no officer/i)
  })
})

describe('scheduleNextList', () => {
  it('draws eggs by list number from the tables', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = newMission(seed)
      scheduleNextList(s)
      expect(s.nextList.number).toBe(2)
      expect(s.nextList.onTurn).toBe(LIST_TURNS[1])
      expect(s.nextList.eggs).toHaveLength(EGGS_BY_LIST[2].count)
      expect(s.nextList.eggs).not.toContain('yellowReaper')
      scheduleNextList(s)
      expect(s.nextList.eggs).toContain('greyCopper')
      expect(s.nextList.eggs).toHaveLength(3)
      scheduleNextList(s)
      scheduleNextList(s)
      expect(s.nextList.number).toBe(5)
      expect(s.nextList.onTurn).toBe(LIST_TURNS[3] + 11)
      expect(s.nextList.eggs).toContain('yellowReaper')
    }
  })
})

describe('standingRead', () => {
  it('reads the gap between renown and expectation', () => {
    const s = newMission(1)
    s.turn = 20
    s.renown = 30
    s.expectation = 10
    expect(standingRead(s).word).toBe('secure')
    s.expectation = 28
    expect(standingRead(s).word).toBe('watched')
    s.expectation = 31
    expect(standingRead(s).word).toBe('in danger')
  })
})

function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function playRandomly(s: GameState, next: () => number): void {
  const pick = <T>(xs: T[]): T => xs[Math.floor(next() * xs.length)]
  if (s.phase === 'result') return continueTurn(s)
  const c = s.current
  if (c?.kind === 'event') {
    const options = currentView(s)!.options.filter((o) => o.available)
    expect(options.length).toBeGreaterThan(0)
    return choose(s, pick(options).id)
  }
  if (c?.kind === 'order') {
    const v = orderView(s)!
    if (v.freeDragons.length >= v.dragons && next() < 0.7) {
      const ids = v.freeDragons.slice(0, v.dragons).map((d) => d.id)
      return acceptOrder(s, ids, v.riders.length && next() < 0.5 ? pick(v.riders).id : null)
    }
    return declineOrder(s)
  }
  if (c?.kind === 'putForward') {
    const xs = eligibleCandidates(s)
    return putForward(s, xs.length && next() < 0.8 ? pick(xs).id : null)
  }
  if (s.phase === 'list') return playList(s, pick)
  throw new Error(`stuck in phase ${s.phase}`)
}

function playList(s: GameState, pick: <T>(xs: T[]) => T): void {
  const stage = s.list!.stage
  if (stage === 'claim') return listClaim(s, pick(listStanding(s).eggsLeft))
  if (stage !== 'player') return listAdvance(s)
  const moves = [
    ...s.figures.filter((f) => callPreview(s, f.id).available).map((f) => () => listCall(s, f.id)),
    ...(speakPreview(s).available ? [() => listSpeak(s)] : []),
    ...(giftPreview(s).available ? [() => listGift(s)] : []),
    ...(holdPreview(s).available ? [() => listHold(s)] : []),
  ]
  expect(moves.length).toBeGreaterThan(0)
  pick(moves)()
}

describe('a random mission', () => {
  it('continues 60 turns for seeds 1–50 without throwing and survives JSON', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = newMission(seed)
      const next = rng(seed * 7919)
      let continues = 0
      while (continues < 60 && s.phase !== 'ended') {
        if (s.phase === 'result') continues++
        playRandomly(s, next)
      }
      expect(JSON.parse(JSON.stringify(s))).toEqual(s)
    }
  })
})

describe('a random mission with real lists', () => {
  beforeEach(async () => {
    const actual = await vi.importActual<typeof import('../src/game/list')>('../src/game/list')
    vi.mocked(openList).mockImplementation(actual.openList)
  })
  afterEach(() => vi.mocked(openList).mockReset())

  it('plays 60 turns for seeds 1–50 through every list without throwing', () => {
    let lists = 0
    let later = 0
    for (let seed = 1; seed <= 50; seed++) {
      const s = newMission(seed)
      const next = rng(seed * 104729)
      let continues = 0
      while (continues < 60 && s.phase !== 'ended') {
        if (s.phase === 'result') continues++
        if (s.phase === 'list' && s.list!.stage === 'room' && s.list!.round === 1 && s.list!.moves.length === 0) {
          lists++
          if (s.list!.number > 1) later++
          expect(JSON.parse(JSON.stringify(s))).toEqual(s)
        }
        playRandomly(s, next)
      }
      expect(s.chronicle.find((line) => line.includes('list 1,'))).toMatch(/won a Winchester/)
      expect(s.dragons.length).toBeLessThanOrEqual(MAX_DRAGONS)
      expect(JSON.parse(JSON.stringify(s))).toEqual(s)
    }
    expect(lists).toBeGreaterThan(50)
    expect(later).toBeGreaterThan(0)
  })
})
