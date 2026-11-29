import { RENOWN_GOAL } from './balance'
import { BREED_NAMES } from './content/cast'
import type { GameState } from './types'

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)
const listOf = (xs: string[]) =>
  xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`

function opening(s: GameState): string {
  const expected = Math.round(s.expectation)
  if (s.ending === 'promoted') {
    return `Turn ${s.turn}. The Admiralty gives you a bigger covert: ${s.renown} renown against the ${RENOWN_GOAL} asked of you, and your name is known.`
  }
  if (s.ending === 'relieved') {
    return `Turn ${s.turn}. You are relieved of command. Your renown stood at ${s.renown} when ${expected} was expected of you, and the Admiralty had run out of patience.`
  }
  return `Turn ${s.turn}. With no dragon left to command, the berth is given to another officer, and you are put ashore.`
}

function wing(s: GameState): string {
  if (s.dragons.length === 0) return 'The wing: no dragon was left in it.'
  const lines = s.dragons.map((d) => {
    const captain = s.officers.find((o) => o.id === d.captainId)
    return `${d.name}, a ${BREED_NAMES[d.breed]} under ${captain?.name ?? 'no captain'}`
  })
  return `The wing: ${listOf(lines)}.`
}

function people(s: GameState): string {
  const friends = s.figures.filter((f) => f.tier >= 2).map((f) => `${f.name} (${signed(f.tier)})`)
  const foes = s.figures.filter((f) => f.tier <= -2).map((f) => `${f.name} (${signed(f.tier)})`)
  const parts: string[] = []
  if (friends.length) parts.push(`Stood by you: ${listOf(friends)}.`)
  if (foes.length) parts.push(`Against you: ${listOf(foes)}.`)
  return parts.length ? parts.join(' ') : 'Nobody stood very far for you or against you.'
}

function losses(s: GameState): string {
  const dead = s.officers.filter((o) => o.status === 'dead').map((o) => `${o.name}, killed`)
  const gone = s.officers.filter((o) => o.status === 'gone').map((o) => `${o.name}, who left the wing`)
  const dragons = s.lostDragons.map((d) => `${d}, lost`)
  const all = [...dead, ...dragons, ...gone]
  return all.length ? `Lost on the way: ${listOf(all)}.` : 'Nobody was lost on the way.'
}

export function writeEpilogue(s: GameState): string[] {
  const last = s.reports.map((r) => `${r.title}: ${r.text}`)
  return [opening(s), ...last, wing(s), people(s), losses(s)]
}
