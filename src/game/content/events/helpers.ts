import { NO_MORE_LISTS } from '../../balance'
import type { Dragon, Effect, EventTemplate, GameState, Officer, Slots } from '../../types'
import { ALL_ORDERS } from '../orders'

export type Chooser = <T>(xs: T[]) => T
export type Cast = (s: GameState, pick: Chooser) => Slots | null

export const people = (...ids: string[]): Slots => Object.fromEntries(ids.map((id) => [id, id]))

export const staged = (
  cast: Cast,
  also: (s: GameState) => boolean = () => true,
): Pick<EventTemplate, 'when' | 'cast'> => ({
  when: (s) => also(s) && cast(s, (xs) => xs[0]) !== null,
  cast,
})

export const tier = (figure: string, by: number, hidden = false): Effect =>
  hidden ? { t: 'tier', figure, by, hidden } : { t: 'tier', figure, by }
export const earn = (figure: string): Effect => tier(figure, 1)

type Part = Effect | ((s: GameState, slots: Slots) => Effect[])

export const fx =
  (...parts: Part[]) =>
  (s: GameState, slots: Slots): Effect[] =>
    parts.flatMap((p) => (typeof p === 'function' ? p(s, slots) : [p]))

// Ordinary civility never lifts anyone past +2; the last step has to be earned.
export const warm =
  (figure: string): Part =>
  (s, slots) =>
    tierOf(s, slots[figure] ?? figure) < 2 ? [tier(figure, 1)] : []
export const renown = (by: number): Effect => ({ t: 'renown', by })
export const coin = (by: number): Effect => ({ t: 'coin', by })
export const record = (officer: string, by: number, deed?: string): Effect => ({ t: 'record', officer, by, deed })
export const loyalty = (officer: string, by: number): Effect => ({ t: 'loyalty', officer, by })
export const queue = (event: string, inTurns: number): Effect => ({ t: 'queue', event, inTurns })
export const flag = (key: string, value: number): Effect => ({ t: 'flag', key, value })
export const edge = (by: number): Effect => ({ t: 'listEdge', by })
export const mend = (dragon: string, turns: number): Effect => ({ t: 'mend', dragon, turns })
export const hold = (officer: string, dragon: string): Effect => ({ t: 'hold', officer, dragon })
export const release = (officer: string): Effect => ({ t: 'release', officer })
export const leave = (officer: string): Effect => ({ t: 'leave', officer })

export const tierOf = (s: GameState, id: string): number => s.figures.find((f) => f.id === id)?.tier ?? 0

export function hands(s: GameState): Officer[] {
  const riding = new Set(s.active.map((a) => a.riderId))
  return s.officers.filter((o) => o.status === 'serving' && o.rank !== 'captain' && !riding.has(o.id))
}

export const freeHands = (s: GameState): Officer[] => hands(s).filter((o) => o.heldForDragonId === null)

export const juniors = (s: GameState): Officer[] => freeHands(s).filter((o) => o.rank !== 'lieutenant')

export const atHome = (s: GameState): Dragon[] => s.dragons.filter((d) => (d.awayUntil ?? 0) <= s.turn)

export const sound = (s: GameState): Dragon[] => atHome(s).filter((d) => (d.mendingUntil ?? 0) <= s.turn)

export const listIn = (s: GameState): number =>
  s.nextList.onTurn >= NO_MORE_LISTS ? Infinity : s.nextList.onTurn - s.turn

export const listAhead = (s: GameState): boolean => listIn(s) !== Infinity

export const listWithin = (s: GameState, turns: number): boolean => listIn(s) >= 1 && listIn(s) <= turns

export const promiseKey = (officerId: string): string => `promised:${officerId}`

export const unpromised = (s: GameState, o: Officer): boolean => !s.flags[promiseKey(o.id)]

export function promiseDue(s: GameState, o: Officer): 'kept' | 'broken' | null {
  const n = s.flags[promiseKey(o.id)]
  if (!n || n >= s.nextList.number) return null
  const stood = s.chronicle.some((line) => line.includes(`: list ${n}, ${o.name} `))
  return stood ? 'kept' : 'broken'
}

const PRIVATE: Record<string, number> = Object.fromEntries(
  ALL_ORDERS.filter((o) => o.asker === 'patron').map((o) => [o.title, o.awayTurns]),
)

export function flewPrivateErrandSince(s: GameState, turn: number): boolean {
  const away = (id: string) => ALL_ORDERS.find((o) => o.id === id)
  if (s.active.some((a) => a.askerId !== null && a.returnsOn - (away(a.templateId)?.awayTurns ?? 0) >= turn)) {
    return true
  }
  return s.chronicle.some((line) => {
    const m = /^Turn (\d+): (.+), (?:delivered|failed)\.$/.exec(line)
    return m !== null && PRIVATE[m[2]] !== undefined && Number(m[1]) - PRIVATE[m[2]] >= turn
  })
}
