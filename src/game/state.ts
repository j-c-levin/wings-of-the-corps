import { EXPECT_SHARE, LIST_TURNS, RENOWN_GOAL, UNDER_LIMIT, VERSION } from './balance'
import { FIGURES, STARTING_OFFICERS } from './content/cast'
import type { Dragon, Figure, GameState, Officer, Tier } from './types'

export function baseState(seed: number): GameState {
  return {
    version: VERSION,
    seed,
    rng: seed >>> 0,
    turn: 1,
    phase: 'event',
    ending: null,
    renown: 0,
    expectation: 0,
    underFor: 0,
    coin: 0,
    figures: structuredClone(FIGURES),
    officers: structuredClone(STARTING_OFFICERS),
    dragons: [],
    active: [],
    current: null,
    result: null,
    reports: [],
    queue: [],
    seen: {},
    flags: {},
    list: null,
    nextList: { onTurn: LIST_TURNS[0], number: 1, eggs: ['yellowReaper', 'greyCopper', 'winchester'] },
    listEdge: 0,
    candidateId: null,
    chronicle: [],
    epilogue: [],
  }
}

function find<T extends { id: string }>(xs: T[], id: string, what: string): T {
  const found = xs.find((x) => x.id === id)
  if (!found) throw new Error(`unknown ${what} ${id}`)
  return found
}

export const figure = (s: GameState, id: string): Figure => find(s.figures, id, 'figure')
export const officer = (s: GameState, id: string): Officer => find(s.officers, id, 'officer')
export const dragon = (s: GameState, id: string): Dragon => find(s.dragons, id, 'dragon')

export function moveTier(s: GameState, figureId: string, by: number): Tier {
  const f = figure(s, figureId)
  f.tier = Math.max(-3, Math.min(3, f.tier + by)) as Tier
  if (by > 0) f.strained = false
  return f.tier
}

export function gainRenown(s: GameState, by: number): void {
  s.renown = Math.max(0, s.renown + by)
  if (by > 0) s.expectation += by * EXPECT_SHARE
}

export function freeDragons(s: GameState): Dragon[] {
  return s.dragons.filter(
    (d) => (d.awayUntil ?? 0) <= s.turn && (d.mendingUntil ?? 0) <= s.turn,
  )
}

export function checkEnding(s: GameState): void {
  if (s.ending) return
  s.underFor = s.renown < s.expectation ? s.underFor + 1 : 0
  if (s.renown >= RENOWN_GOAL) s.ending = 'promoted'
  else if (s.underFor >= UNDER_LIMIT) s.ending = 'relieved'
  else if (s.nextList.number > 1 && s.dragons.length === 0) s.ending = 'wing-lost'
  if (s.ending) s.phase = 'ended'
}
