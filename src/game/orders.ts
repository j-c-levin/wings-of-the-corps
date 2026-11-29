import {
  BASE_SUCCESS,
  DECLINE_RENOWN,
  EVENT_GAP,
  DRAGON_LOSS,
  FAIL_RENOWN,
  FAIL_SHARE,
  NO_MORE_LISTS,
  ODDS_CEIL,
  ODDS_FLOOR,
  OFFICER_DEATH,
  ORDER_COIN,
  ORDER_RENOWN,
  POWER,
  POWER_STEP,
  RECORD_CAPTAIN,
  RECORD_RIDER,
  SKILL_BASE,
  SKILL_STEP,
  WOUND_TURNS,
} from './balance'
import { ALL_ORDERS } from './content/orders'
import { applyEffects, fill, previewEffects } from './effects'
import { LAST_ERRAND } from './flags'
import { chance, int, pick } from './rng'
import { dragon, figure, freeDragons, officer, reopenLists } from './state'
import type {
  ActiveOrder,
  Change,
  Dragon,
  Effect,
  Figure,
  GameState,
  Odds,
  Officer,
  OrderTemplate,
  Slots,
} from './types'

export const ORDERS: Record<string, OrderTemplate> = Object.fromEntries(
  ALL_ORDERS.map((o) => [o.id, o]),
)

const AT_STAKE: Record<OrderTemplate['stakes'], string> = {
  wounds: 'wounds and time',
  officer: 'an officer’s life',
  dragon: 'the dragon itself',
}

function template(id: string): OrderTemplate {
  const t = ORDERS[id]
  if (!t) throw new Error(`unknown order ${id}`)
  return t
}

function oddsWord(p: number): Odds['word'] {
  return p >= 0.85 ? 'slight' : p >= 0.7 ? 'fair' : p >= 0.5 ? 'grave' : 'desperate'
}

export function orderOdds(
  s: GameState,
  templateId: string,
  dragonIds: string[],
  riderId: string | null,
): Odds {
  const t = template(templateId)
  const sent = dragonIds.map((id) => dragon(s, id))
  const power = sent.reduce((n, d) => n + POWER[d.breed], 0)
  const crew = [...sent.map((d) => d.captainId), ...(riderId ? [riderId] : [])]
  const skill = Math.max(SKILL_BASE, ...crew.map((id) => officer(s, id).skill))
  const raw =
    BASE_SUCCESS[t.difficulty - 1] + POWER_STEP * (power - t.minPower) + SKILL_STEP * (skill - SKILL_BASE)
  const success = Math.min(ODDS_CEIL, Math.max(ODDS_FLOOR, raw))
  return { success, word: oddsWord(success), atStake: AT_STAKE[t.stakes] }
}

function failRenown(s: GameState, t: OrderTemplate): number {
  return FAIL_RENOWN[t.difficulty - 1] + Math.round(FAIL_SHARE * Math.max(0, s.expectation))
}

const seenKey = (id: string) => `order:${id}`

function patronsWhoMayAsk(s: GameState): Figure[] {
  return s.figures.filter((f) => f.role === 'patron' && f.tier >= -1 && f.tier <= 2)
}

export function offerOrder(s: GameState, maxDragons = Infinity): boolean {
  const flying = new Set(s.active.map((a) => a.templateId))
  const askers = patronsWhoMayAsk(s)
  const eligible = Object.values(ORDERS).filter((t) => {
    const seen = s.seen[seenKey(t.id)]
    if (flying.has(t.id) || t.dragons > maxDragons || (seen !== undefined && s.turn - seen < EVENT_GAP)) return false
    return (t.asker === 'admiralty' || askers.length > 0) && (t.when?.(s) ?? true)
  })
  if (eligible.length === 0) return false
  const t = pick(s, eligible)
  s.seen[seenKey(t.id)] = s.turn
  s.current = { kind: 'order', templateId: t.id, askerId: t.asker === 'patron' ? pick(s, askers).id : null }
  s.phase = 'event'
  return true
}

function offered(s: GameState): { t: OrderTemplate; askerId: string | null } {
  if (s.phase !== 'event' || s.current?.kind !== 'order') throw new Error('no order is waiting')
  return { t: template(s.current.templateId), askerId: s.current.askerId }
}

function riders(s: GameState, t: OrderTemplate): Officer[] {
  if (!t.notable) return []
  const flying = new Set(s.active.map((a) => a.riderId))
  return s.officers.filter(
    (o) =>
      o.status === 'serving' && o.rank !== 'captain' && o.heldForDragonId === null && !flying.has(o.id),
  )
}

function declineEffects(t: OrderTemplate, askerId: string | null): Effect[] {
  return t.asker === 'patron' && askerId
    ? [{ t: 'tier', figure: askerId, by: -1 }]
    : [{ t: 'renown', by: -DECLINE_RENOWN[t.difficulty - 1] }]
}

const askerSlots = (askerId: string | null): Slots => (askerId ? { asker: askerId } : {})

export function orderView(s: GameState): {
  title: string
  body: string
  asker: Figure | null
  declineCost: Change[]
  failCost: Change[]
  dragons: 1 | 2
  returnsOn: number
  notable: boolean
  freeDragons: Dragon[]
  riders: Officer[]
} | null {
  if (s.current?.kind !== 'order') return null
  const t = template(s.current.templateId)
  const askerId = s.current.askerId
  const slots = askerSlots(askerId)
  return {
    title: fill(t.title, slots, s),
    body: fill(t.body, slots, s),
    asker: askerId ? figure(s, askerId) : null,
    declineCost: previewEffects(s, declineEffects(t, askerId), slots),
    failCost: [
      { label: 'Renown', detail: `-${failRenown(s, t)} if it fails`, tone: 'bad' },
      ...(askerId ? [{ label: figure(s, askerId).name, detail: '-1 if it fails', tone: 'bad' as const }] : []),
    ],
    dragons: t.dragons,
    returnsOn: s.turn + t.awayTurns,
    notable: t.notable,
    freeDragons: freeDragons(s),
    riders: riders(s, t),
  }
}

export function acceptOrder(s: GameState, dragonIds: string[], riderId: string | null): void {
  const { t, askerId } = offered(s)
  const free = new Set(freeDragons(s).map((d) => d.id))
  if (dragonIds.length !== t.dragons || new Set(dragonIds).size !== t.dragons) {
    throw new Error(`this order needs ${t.dragons} dragon(s)`)
  }
  if (!dragonIds.every((id) => free.has(id))) throw new Error('that dragon is not free')
  if (riderId !== null && !riders(s, t).some((o) => o.id === riderId)) {
    throw new Error('that officer cannot ride on this order')
  }
  const returnsOn = s.turn + t.awayTurns
  const sent = dragonIds.map((id) => dragon(s, id))
  for (const d of sent) d.awayUntil = returnsOn
  s.active.push({
    templateId: t.id,
    askerId,
    dragonIds,
    riderId,
    returnsOn,
    success: orderOdds(s, t.id, dragonIds, riderId).success,
    failRenown: failRenown(s, t),
  })
  if (t.asker === 'patron') s.flags[LAST_ERRAND] = s.turn
  const names = sent.map((d) => d.name).join(' and ')
  s.result = {
    title: fill(t.title, askerSlots(askerId), s),
    text: `${names} ${sent.length > 1 ? 'are' : 'is'} away on the order, due back on turn ${returnsOn}.`,
    changes: sent.map((d) => ({ label: d.name, detail: `away until turn ${returnsOn}`, tone: 'neutral' })),
  }
  s.current = null
  s.phase = 'result'
}

export function declineOrder(s: GameState): void {
  const { t, askerId } = offered(s)
  const slots = askerSlots(askerId)
  const changes = applyEffects(s, declineEffects(t, askerId), slots)
  s.result = {
    title: fill(t.title, slots, s),
    text: askerId ? fill('{asker} will remember that you could not oblige.', slots, s) : 'The Admiralty notes your refusal.',
    changes,
  }
  s.current = null
  s.phase = 'result'
}

function killOfficer(s: GameState, o: Officer, changes: Change[], lines: string[]): void {
  o.status = 'dead'
  o.heldForDragonId = null
  changes.push({ label: o.name, detail: 'killed', tone: 'bad' })
  lines.push(`${o.name} did not come home.`)
  for (const d of s.dragons.filter((x) => x.captainId === o.id)) {
    const heir = s.officers.find((x) => x.status === 'serving' && x.heldForDragonId === d.id)
    if (heir) {
      heir.rank = 'captain'
      heir.heldForDragonId = null
      d.captainId = heir.id
      changes.push({ label: heir.name, detail: `takes ${d.name}`, tone: 'neutral' })
      lines.push(`${heir.name}, kept beside ${d.name} for this, now has the captaincy.`)
    } else {
      loseDragon(s, d, changes, lines)
    }
  }
}

function loseDragon(s: GameState, d: Dragon, changes: Change[], lines: string[]): void {
  s.dragons = s.dragons.filter((x) => x.id !== d.id)
  for (const o of s.officers) if (o.heldForDragonId === d.id) o.heldForDragonId = null
  changes.push({ label: d.name, detail: 'lost', tone: 'bad' })
  lines.push(`${d.name} is lost to the Corps.`)
  const capped = s.nextList.onTurn === NO_MORE_LISTS
  reopenLists(s)
  if (capped && s.nextList.onTurn !== NO_MORE_LISTS) {
    changes.push({ label: 'The next list', detail: `turn ${s.nextList.onTurn}`, tone: 'neutral' })
  }
  const captain = officer(s, d.captainId)
  if (captain.status === 'serving') {
    captain.rank = 'lieutenant'
    captain.deeds.push(`Lost ${d.name}`)
    changes.push({ label: captain.name, detail: 'lieutenant again', tone: 'bad' })
  }
}

function resolveOne(s: GameState, a: ActiveOrder): void {
  const t = template(a.templateId)
  const sent = a.dragonIds.filter((id) => s.dragons.some((d) => d.id === id))
  const rider = a.riderId && officer(s, a.riderId).status === 'serving' ? a.riderId : null
  const slots: Slots = { ...askerSlots(a.askerId), ...(sent[0] ? { dragon: sent[0] } : {}) }
  const patron = t.asker === 'patron' && a.askerId ? figure(s, a.askerId) : null
  const won = sent.length > 0 && chance(s, a.success ?? orderOdds(s, t.id, sent, rider).success)
  const changes: Change[] = []
  const lines = [fill(won ? t.success : t.failure, slots, s)]

  if (won) {
    const effects: Effect[] = [
      { t: 'renown', by: ORDER_RENOWN[t.difficulty - 1] },
      { t: 'coin', by: ORDER_COIN[t.difficulty - 1] },
      ...sent.map((id): Effect => ({ t: 'record', officer: dragon(s, id).captainId, by: RECORD_CAPTAIN })),
    ]
    if (t.notable && rider) effects.push({ t: 'record', officer: rider, by: RECORD_RIDER, deed: t.title })
    if (patron && patron.tier < 2) effects.push({ t: 'tier', figure: patron.id, by: 1 })
    changes.push(...applyEffects(s, effects, slots))
  } else {
    changes.push(...applyEffects(s, [{ t: 'renown', by: -(a.failRenown ?? failRenown(s, t)) }], slots))
    if (patron) changes.push(...applyEffects(s, [{ t: 'tier', figure: patron.id, by: -1 }], slots))
    if (t.stakes === 'officer' && sent.length > 0 && chance(s, OFFICER_DEATH)) {
      killOfficer(s, officer(s, rider ?? dragon(s, sent[0]).captainId), changes, lines)
    }
    if (t.stakes === 'dragon' && sent.length > 0 && chance(s, DRAGON_LOSS)) {
      loseDragon(s, dragon(s, pick(s, sent)), changes, lines)
    }
    for (const id of sent.filter((x) => s.dragons.some((d) => d.id === x))) {
      const turns = int(s, WOUND_TURNS[0], WOUND_TURNS[1])
      changes.push(...applyEffects(s, [{ t: 'mend', dragon: id, turns }], slots))
    }
  }
  s.reports.push({ title: fill(t.title, slots, s), text: lines.join(' '), changes })
  s.chronicle.push(`Turn ${s.turn}: ${fill(t.title, slots, s)}, ${won ? 'delivered' : 'failed'}.`)
}

export function resolveReturns(s: GameState): void {
  const due = s.active.filter((a) => a.returnsOn <= s.turn)
  s.active = s.active.filter((a) => a.returnsOn > s.turn)
  for (const a of due) resolveOne(s, a)
}
