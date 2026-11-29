import {
  EGGS_BY_LIST,
  EXPECT_CAP,
  EXPECT_SHARE,
  LIST_EVERY,
  LIST_REOPEN,
  LIST_TURNS,
  MAX_DRAGONS,
  NO_MORE_LISTS,
  POWER,
  RELIEF_FROM,
  RENOWN_GOAL,
  STANDING_MARGIN,
  UNDER_LIMIT,
  VERSION,
} from './balance'
import { FIGURES, STARTING_OFFICERS } from './content/cast'
import { writeEpilogue } from './ending'
import { pick } from './rng'
import type { Breed, Change, Dragon, Figure, GameState, Officer, Tier } from './types'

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
    field: [],
    lostDragons: [],
    chronicle: [],
    epilogue: [],
  }
}

export class Unresolvable extends Error {}

function find<T extends { id: string }>(xs: T[], id: string, what: string): T {
  const found = xs.find((x) => x.id === id)
  if (!found) throw new Unresolvable(`unknown ${what} ${id}`)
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
  if (by > 0) raiseExpectation(s, by * EXPECT_SHARE)
}

export function raiseExpectation(s: GameState, by: number): void {
  s.expectation = Math.max(s.expectation, Math.min(EXPECT_CAP, s.expectation + by))
}

export function remember(s: GameState, figureId: string, line: string): void {
  const f = s.figures.find((x) => x.id === figureId)
  if (f && f.memory.at(-1) !== line) f.memory.push(line)
}

export function freeDragons(s: GameState): Dragon[] {
  return s.dragons.filter(
    (d) => (d.awayUntil ?? 0) <= s.turn && (d.mendingUntil ?? 0) <= s.turn,
  )
}

export function checkEnding(s: GameState): void {
  if (s.ending) return
  s.underFor = s.renown < s.expectation && s.turn >= RELIEF_FROM ? s.underFor + 1 : 0
  if (s.renown >= RENOWN_GOAL) s.ending = 'promoted'
  else if (s.underFor >= UNDER_LIMIT) s.ending = 'relieved'
  else if (s.nextList.number > 1 && s.dragons.length === 0) s.ending = 'wing-lost'
  if (!s.ending) return
  s.phase = 'ended'
  s.epilogue = writeEpilogue(s)
}

export function hands(s: GameState): Officer[] {
  const riding = new Set(s.active.map((a) => a.riderId))
  return s.officers.filter((o) => o.status === 'serving' && o.rank !== 'captain' && !riding.has(o.id))
}

export const freeHands = (s: GameState): Officer[] => hands(s).filter((o) => o.heldForDragonId === null)

export const eligibleCandidates = freeHands

export type StandingWord = 'unremarked' | 'secure' | 'comfortable' | 'watched' | 'in danger' | 'patience nearly spent'

export function standingRead(s: GameState): { word: StandingWord; goal: number } {
  const margin = s.renown - s.expectation
  const word: StandingWord =
    s.turn < RELIEF_FROM && margin < 2 * STANDING_MARGIN
      ? 'unremarked'
      : margin < 0
      ? s.underFor >= UNDER_LIMIT - 2 || margin <= -2 * STANDING_MARGIN
        ? 'patience nearly spent'
        : 'in danger'
      : margin < STANDING_MARGIN
        ? 'watched'
        : margin < 2 * STANDING_MARGIN
          ? 'comfortable'
          : 'secure'
  return { word, goal: RENOWN_GOAL }
}

export function dragonStatus(
  s: GameState,
  dragonId: string,
): { state: 'home' | 'away' | 'mending'; until: number | null } {
  const d = dragon(s, dragonId)
  if ((d.awayUntil ?? 0) > s.turn) return { state: 'away', until: d.awayUntil }
  if ((d.mendingUntil ?? 0) > s.turn) return { state: 'mending', until: d.mendingUntil }
  return { state: 'home', until: null }
}

export function turnsToList(s: GameState): number | null {
  return s.nextList.onTurn >= NO_MORE_LISTS ? null : Math.max(0, s.nextList.onTurn - s.turn)
}

export function scheduleNextList(s: GameState): void {
  const number = s.nextList.number + 1
  const planned = LIST_TURNS[number - 1] ?? s.nextList.onTurn + LIST_EVERY
  const table = EGGS_BY_LIST[Math.min(number, 4)]
  const eggs: Breed[] = [...table.fixed]
  while (eggs.length < table.count) eggs.push(pick(s, table.pool))
  eggs.sort((a, b) => POWER[b] - POWER[a])
  const onTurn = s.dragons.length >= MAX_DRAGONS ? NO_MORE_LISTS : Math.max(planned, s.turn + 1)
  s.nextList = { number, onTurn, eggs }
}

export function reopenLists(s: GameState): void {
  if (s.nextList.onTurn !== NO_MORE_LISTS || s.dragons.length >= MAX_DRAGONS) return
  const planned = LIST_TURNS[s.nextList.number - 1] ?? 0
  s.nextList.onTurn = Math.max(planned, s.turn + LIST_REOPEN)
}

export function sitOutList(s: GameState): Change[] {
  return s.officers
    .filter((o) => o.status === 'serving' && o.heldForDragonId !== null)
    .map((o) => {
      o.loyalty -= 1
      return { label: o.name, detail: 'loyalty -1, held back from the list', tone: 'bad' }
    })
}
