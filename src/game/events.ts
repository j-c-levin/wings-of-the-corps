import { EVENT_GAP, ORDER_SHARE, QUIET_COST, SQUEEZE_SHARE } from './balance'
import { ALL_EVENTS } from './content/events'
import { OPENING_ID, SPONSORSHIP } from './content/events/opening'
import { applyEffects, fill, previewEffects } from './effects'
import { offerOrder } from './orders'
import { chance, next, pick } from './rng'
import { Unresolvable, figure, freeDragons, officer } from './state'
import type { Change, Effect, EventTemplate, GameState, OptionTemplate, Slots } from './types'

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

function drawEvent(s: GameState): boolean {
  const pool = eligibleEvents(s).map((id) => EVENTS[id])
  while (pool.length > 0) {
    const total = pool.reduce((n, t) => n + (t.weight ?? 1), 0)
    let r = next(s) * total
    const i = Math.max(0, pool.findIndex((t) => (r -= t.weight ?? 1) < 0))
    if (instantiate(s, pool[i].id)) return true
    pool.splice(i, 1)
  }
  return false
}

export function pickNext(s: GameState): void {
  const squeeze = chance(s, SQUEEZE_SHARE)
  const free = squeeze ? Infinity : freeDragons(s).length
  const wantOrder = free > 0 && chance(s, ORDER_SHARE)
  if (wantOrder && offerOrder(s, free)) return
  if (drawEvent(s)) return
  if (offerOrder(s, free) || offerOrder(s)) return
  instantiate(s, QUIET_ID)
}

function effectsOf(s: GameState, o: OptionTemplate, slots: Slots): Effect[] {
  return typeof o.effects === 'function' ? o.effects(structuredClone(s), slots) : o.effects
}

export function optionAvailability(
  s: GameState,
  o: OptionTemplate,
  slots: Slots,
): { available: boolean; reason: string | null } {
  const n = o.needs
  if (n?.coin !== undefined && s.coin < n.coin) return { available: false, reason: `Needs ${n.coin} coin` }
  if (n?.freeDragon && freeDragons(s).length === 0) return { available: false, reason: 'No dragon is free' }
  if (n?.tierAtLeast) {
    const f = figure(s, slots[n.tierAtLeast.figure] ?? n.tierAtLeast.figure)
    if (f.tier < n.tierAtLeast.tier) {
      const t = n.tierAtLeast.tier
      return { available: false, reason: `Needs ${f.name} at ${t > 0 ? `+${t}` : t} or better` }
    }
  }
  try {
    const trial = structuredClone(s)
    applyEffects(trial, effectsOf(trial, o, slots), slots)
  } catch {
    return { available: false, reason: 'Not possible now' }
  }
  return { available: true, reason: null }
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
  const need = o.needs?.coin ?? 0
  const trial = s.coin < need ? { ...s, coin: need } : s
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
        changes: previewOption(s, t.id, o, c.slots),
      }
    }),
  }
}

export function choose(s: GameState, optionId: string): void {
  const c = s.current
  if (s.phase !== 'event' || c?.kind !== 'event') throw new Error('no event is waiting')
  const t = template(c.templateId)
  const o = t.options.find((x) => x.id === optionId)
  if (!o) throw new Error(`unknown option ${optionId}`)
  const { available, reason } = optionAvailability(s, o, c.slots)
  if (!available) throw new Error(reason ?? 'option unavailable')
  const changes = [
    ...applyEffects(s, effectsOf(s, o, c.slots), c.slots),
    ...sponsorChanges(s, t.id, o.id, true),
  ]
  s.result = { title: fill(t.title, c.slots, s), text: fill(o.result, c.slots, s), changes }
  s.current = null
  s.phase = 'result'
}
