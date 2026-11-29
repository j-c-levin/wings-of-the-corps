import { EVENT_GAP, EXTREME_WEIGHT, FIRST_ORDER_BY, FIRST_ORDER_MAX, ORDER_DROUGHT, ORDER_SHARE, QUIET_COST, SOUND_POWER } from './balance'
import { ALL_EVENTS } from './content/events'
import { OPENING_ID, SPONSORSHIP } from './content/events/opening'
import { applyEffects, fill, previewEffects } from './effects'
import { lastOrderTurn, leastRecent, offerOrder } from './orders'
import { chance, next, pick } from './rng'
import { Unresolvable, figure, freeDragons, officer, remember } from './state'
import type { Change, Effect, EventTemplate, Figure, GameState, OptionTemplate, Slots, Tier } from './types'

export { OPENING_ID }
export const QUIET_ID = 'quiet'

const quiet: EventTemplate = {
  id: QUIET_ID,
  category: 'society',
  title: 'A Quiet Week',
  body:
    'Nothing is asked of you this week, which in the Corps is itself a kind of news. {patron} is getting up a subscription for the widows of the Channel Fleet and has sent round the list.',
  cast: (s, p) => ({ patron: p(s.figures.filter((f) => f.role === 'patron')).id }),
  options: [
    {
      id: 'subscribe',
      label: 'Put your name down handsomely',
      needs: { coin: QUIET_COST },
      effects: [
        { t: 'coin', by: -QUIET_COST },
        { t: 'tier', figure: 'patron', by: 1 },
      ],
      result: '{patron} reads your name aloud at dinner, twice.',
    },
    {
      id: 'regrets',
      label: 'Send your regrets',
      effects: [],
      result: '{patron} receives your note and says nothing about it, pointedly.',
    },
  ],
}

export const EVENTS: Record<string, EventTemplate> = Object.fromEntries(
  [...ALL_EVENTS, quiet].map((e) => [e.id, e]),
)

function template(id: string): EventTemplate {
  const t = EVENTS[id]
  if (!t) throw new Error(`unknown event ${id}`)
  return t
}

export function present(s: GameState, templateId: string, slots: Slots): void {
  template(templateId)
  s.current = { kind: 'event', templateId, slots }
  s.seen[templateId] = s.turn
  s.phase = 'event'
}

export function instantiate(s: GameState, templateId: string): boolean {
  const t = template(templateId)
  const slots = t.cast ? t.cast(s, <T>(xs: T[]): T => pick(s, xs)) : {}
  if (!slots) return false
  present(s, templateId, slots)
  return true
}

export function eligibleEvents(s: GameState): string[] {
  return Object.values(EVENTS)
    .filter((t) => {
      if (t.category === 'opening' || t.id === QUIET_ID) return false
      const seen = s.seen[t.id]
      if (seen !== undefined && (t.once || s.turn - seen < EVENT_GAP)) return false
      return t.when?.(s) ?? true
    })
    .map((t) => t.id)
}

function tempered(s: GameState): GameState | null {
  if (!s.figures.some((f) => Math.abs(f.tier) >= 2)) return null
  const t = structuredClone(s)
  for (const f of t.figures) f.tier = Math.max(-1, Math.min(1, f.tier)) as Tier
  return t
}

export function eventWeight(s: GameState, t: EventTemplate, calm: GameState | null = tempered(s)): number {
  const base = t.weight ?? 1
  if (!calm || !t.when) return base
  return t.when(calm) ? base : base * EXTREME_WEIGHT
}

function drawEvent(s: GameState): boolean {
  const calm = tempered(s)
  let left = eligibleEvents(s).map((id) => EVENTS[id])
  while (left.length > 0) {
    const pool = leastRecent(left, (t) => s.seen[t.id])
    const weights = pool.map((t) => eventWeight(s, t, calm))
    const total = weights.reduce((n, w) => n + w, 0)
    let r = next(s) * total
    const i = Math.max(0, weights.findIndex((w) => (r -= w) < 0))
    if (instantiate(s, pool[i].id)) return true
    left = left.filter((t) => t !== pool[i])
  }
  return false
}

export function orderShare(s: GameState): number {
  const sound = s.dragons.filter((d) => (d.mendingUntil ?? 0) <= s.turn).length
  return s.dragons.length ? ORDER_SHARE * (sound / s.dragons.length) ** SOUND_POWER : 0
}

export function firstOrderDue(s: GameState): boolean {
  return lastOrderTurn(s) === null && s.turn >= FIRST_ORDER_BY && freeDragons(s).length > 0
}

export function orderDrought(s: GameState): boolean {
  const last = lastOrderTurn(s)
  return last !== null && s.turn - last > ORDER_DROUGHT && freeDragons(s).length > 0
}

export function pickNext(s: GameState): void {
  const cap = lastOrderTurn(s) === null ? FIRST_ORDER_MAX : 4
  if (firstOrderDue(s) && offerOrder(s, cap)) return
  const wantOrder = freeDragons(s).length > 0 && (orderDrought(s) || chance(s, orderShare(s)))
  if (wantOrder && offerOrder(s, cap)) return
  if (drawEvent(s)) return
  if (offerOrder(s, cap)) return
  instantiate(s, QUIET_ID)
}

function effectsOf(s: GameState, o: OptionTemplate, slots: Slots): Effect[] {
  return typeof o.effects === 'function' ? o.effects(structuredClone(s), slots) : o.effects
}

export type OptionLock = 'coin' | 'renown' | 'dragon' | 'standing' | 'other'

function optionAvailability(
  s: GameState,
  o: OptionTemplate,
  slots: Slots,
): { available: boolean; reason: string | null; lock: OptionLock | null } {
  const n = o.needs
  if (n?.coin !== undefined && s.coin < n.coin) return { available: false, reason: `Needs ${n.coin} coin`, lock: 'coin' }
  if (n?.renown !== undefined && s.renown < n.renown) {
    return { available: false, reason: `Needs ${n.renown} renown`, lock: 'renown' }
  }
  if (n?.freeDragon && freeDragons(s).length === 0) return { available: false, reason: 'No dragon is free', lock: 'dragon' }
  if (n?.tierAtLeast) {
    const f = figure(s, slots[n.tierAtLeast.figure] ?? n.tierAtLeast.figure)
    if (f.tier < n.tierAtLeast.tier) {
      const t = n.tierAtLeast.tier
      return { available: false, reason: `Needs ${f.name} at ${t > 0 ? `+${t}` : t} or better`, lock: 'standing' }
    }
  }
  try {
    const trial = structuredClone(s)
    applyEffects(trial, effectsOf(trial, o, slots), slots)
  } catch {
    return { available: false, reason: 'Not possible now', lock: 'other' }
  }
  return { available: true, reason: null, lock: null }
}

function sponsorChanges(s: GameState, templateId: string, optionId: string, apply: boolean): Change[] {
  const sponsor = templateId === OPENING_ID ? SPONSORSHIP[optionId] : undefined
  if (!sponsor) return []
  const changes: Change[] = [
    { label: officer(s, optionId).name, detail: 'put forward at the list', tone: 'good' },
  ]
  if (sponsor.strains) {
    changes.push({ label: figure(s, sponsor.strains).name, detail: 'strained', tone: 'bad' })
  }
  if (apply) {
    s.candidateId = optionId
    if (sponsor.strains) figure(s, sponsor.strains).strained = true
  }
  return changes
}

function previewOption(s: GameState, templateId: string, o: OptionTemplate, slots: Slots): Change[] {
  const coin = o.needs?.coin ?? 0
  const renown = o.needs?.renown ?? 0
  const trial = s.coin < coin || s.renown < renown ? { ...s, coin: Math.max(s.coin, coin), renown: Math.max(s.renown, renown) } : s
  try {
    return [...previewEffects(trial, effectsOf(trial, o, slots), slots), ...sponsorChanges(s, templateId, o.id, false)]
  } catch (e) {
    if (e instanceof Unresolvable) return []
    throw e
  }
}

export interface OptionView {
  id: string
  label: string
  available: boolean
  reason: string | null
  lock: OptionLock | null
  price: number | null
  changes: Change[]
}

export function currentView(
  s: GameState,
): { category: EventTemplate['category']; title: string; body: string; options: OptionView[] } | null {
  const c = s.current
  if (c?.kind !== 'event') return null
  const t = template(c.templateId)
  return {
    category: t.category,
    title: fill(t.title, c.slots, s),
    body: fill(t.body, c.slots, s),
    options: t.options.map((o) => {
      const availability = optionAvailability(s, o, c.slots)
      return {
        id: o.id,
        label: fill(o.label, c.slots, s),
        ...availability,
        price: o.needs?.coin ?? null,
        changes: previewOption(s, t.id, o, c.slots),
      }
    }),
  }
}

const LAPSE: Record<EventTemplate['category'], (them: string) => string> = {
  opening: (them) => `you passed over ${them}`,
  society: (them) => `you slighted ${them} in company`,
  favour: (them) => `you did not oblige ${them}`,
  covert: (them) => `you crossed ${them} in the running of your covert`,
  consequence: (them) => `you went against ${them} when it counted`,
}

function slightPhrase(
  s: GameState,
  f: Figure,
  effects: Effect[],
  slots: Slots,
  category: EventTemplate['category'],
  before: Map<string, number>,
): string {
  const memo = effects.find(
    (e) => e.t === 'tier' && e.by < 0 && e.memo && (slots[e.figure] ?? e.figure) === f.id,
  )
  if (memo?.t === 'tier' && memo.memo) return fill(memo.memo, slots, s)
  const them = f.gender === 'f' ? 'her' : 'him'
  const favoured = s.figures.find((x) => x.tier > before.get(x.id)!)
  if (favoured) return `you favoured ${favoured.name} over ${them}`
  return LAPSE[category](them)
}

export function choose(s: GameState, optionId: string): void {
  const c = s.current
  if (s.phase !== 'event' || c?.kind !== 'event') throw new Error('no event is waiting')
  const t = template(c.templateId)
  const o = t.options.find((x) => x.id === optionId)
  if (!o) throw new Error(`unknown option ${optionId}`)
  const { available, reason } = optionAvailability(s, o, c.slots)
  if (!available) throw new Error(reason ?? 'option unavailable')
  const before = new Map(s.figures.map((f) => [f.id, f.tier]))
  const effects = effectsOf(s, o, c.slots)
  const changes = [...applyEffects(s, effects, c.slots), ...sponsorChanges(s, t.id, o.id, true)]
  const title = fill(t.title, c.slots, s)
  for (const f of s.figures) if (f.tier < before.get(f.id)!) remember(s, f.id, slightPhrase(s, f, effects, c.slots, t.category, before))
  s.result = { title, text: fill(o.result, c.slots, s), changes }
  s.current = null
  s.phase = 'result'
}
