import { DRAGON_CREEP, EXPECT_CREEP, EXPECT_CREEP_FROM, EXPECT_RAMP, FIRST_ORDER_MAX, MAX_DRAGONS } from './balance'
import { OPENING_ID, firstOrderDue, instantiate, pickNext, present } from './events'
import { offerOrder, resolveReturns } from './orders'
import { openList } from './list'
import { baseState, checkEnding, eligibleCandidates, raiseExpectation, scheduleNextList, sitOutList } from './state'
import type { GameState } from './types'

export function newMission(seed: number): GameState {
  const s = baseState(seed)
  instantiate(s, OPENING_ID)
  return s
}

export function wingWeight(s: GameState): number {
  const ramps = s.dragons
    .map((d) => Math.min(1, Math.max(0, s.turn - (d.since ?? -Infinity)) / EXPECT_RAMP))
    .sort((a, b) => b - a)
  return 1 + ramps.slice(1, MAX_DRAGONS).reduce((n, w) => n + w, 0)
}

export function creep(s: GameState): number {
  return EXPECT_CREEP * (1 + DRAGON_CREEP * (wingWeight(s) - 1))
}

export function continueTurn(s: GameState): void {
  if (s.phase !== 'result') throw new Error('nothing to continue from')
  s.result = null
  s.reports = []
  s.current = null
  s.turn++
  resolveReturns(s)
  if (s.turn >= EXPECT_CREEP_FROM) raiseExpectation(s, creep(s))
  checkEnding(s)
  if (s.ending) return

  if (firstOrderDue(s) && s.turn < s.nextList.onTurn && offerOrder(s, FIRST_ORDER_MAX)) return
  const due = s.queue.findIndex((q) => q.onTurn <= s.turn)
  if (due >= 0) {
    const [q] = s.queue.splice(due, 1)
    return present(s, q.event, q.slots)
  }
  if (s.turn >= s.nextList.onTurn) {
    if (s.nextList.number === 1) return openList(s)
    s.current = { kind: 'putForward' }
    s.phase = 'event'
    return
  }
  pickNext(s)
}

export function putForward(s: GameState, officerId: string | null): void {
  if (s.phase !== 'event' || s.current?.kind !== 'putForward') throw new Error('no list is waiting')
  const eligible = eligibleCandidates(s)
  if (officerId !== null) {
    if (!eligible.some((o) => o.id === officerId)) throw new Error(`${officerId} cannot be put forward`)
    s.candidateId = officerId
    s.current = null
    try {
      return openList(s)
    } catch (e) {
      s.candidateId = null
      s.current = { kind: 'putForward' }
      throw e
    }
  }
  const passed = s.nextList.number
  const text =
    eligible.length === 0
      ? 'You had no officer to put forward: every one is a captain already, held beside a dragon, away on an order, or gone. The list passed without you.'
      : 'You stood aside, and the list passed without you.'
  const changes = sitOutList(s)
  scheduleNextList(s)
  s.result = {
    title: 'The List Passes',
    text,
    changes: [...changes, { label: 'The next list', detail: `turn ${s.nextList.onTurn}`, tone: 'neutral' }],
  }
  s.chronicle.push(`Turn ${s.turn}: list ${passed} passed without a candidate of yours.`)
  s.current = null
  s.phase = 'result'
}
