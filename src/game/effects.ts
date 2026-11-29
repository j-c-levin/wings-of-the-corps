import { dragon, figure, gainRenown, moveTier, officer } from './state'
import type { Change, Effect, GameState, Slots } from './types'

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)
const toneOf = (n: number): Change['tone'] => (n > 0 ? 'good' : n < 0 ? 'bad' : 'neutral')

function nameOf(s: GameState, id: string): string | undefined {
  return [...s.figures, ...s.officers, ...s.dragons].find((e) => e.id === id)?.name
}

export function fill(text: string, slots: Slots, s: GameState): string {
  return text.replace(/\{(\w+)(\.title)?\}/g, (whole, key: string, title?: string) => {
    const id = slots[key]
    if (id === undefined) return whole
    if (title) return s.figures.find((f) => f.id === id)?.title ?? whole
    return nameOf(s, id) ?? whole
  })
}

function applyOne(s: GameState, e: Effect, slots: Slots): Change | null {
  const r = (id: string) => slots[id] ?? id
  switch (e.t) {
    case 'tier': {
      const f = figure(s, r(e.figure))
      const from = f.tier
      const to = moveTier(s, f.id, e.by)
      if (to === from) return null
      return { label: f.name, detail: `${signed(from)} → ${signed(to)}`, tone: toneOf(to - from) }
    }
    case 'serve': {
      const f = figure(s, r(e.figure))
      f.strained = false
      return { label: f.name, detail: 'served', tone: 'good' }
    }
    case 'renown': {
      const before = s.renown
      gainRenown(s, e.by)
      const d = s.renown - before
      return d === 0 ? null : { label: 'Renown', detail: signed(d), tone: toneOf(d) }
    }
    case 'coin': {
      const before = s.coin
      s.coin = Math.max(0, s.coin + e.by)
      const d = s.coin - before
      return d === 0 ? null : { label: 'Coin', detail: signed(d), tone: toneOf(d) }
    }
    case 'record': {
      const o = officer(s, r(e.officer))
      o.record += e.by
      if (e.deed) o.deeds.push(e.deed)
      return { label: o.name, detail: `record ${signed(e.by)}`, tone: toneOf(e.by) }
    }
    case 'loyalty': {
      const o = officer(s, r(e.officer))
      o.loyalty += e.by
      return { label: o.name, detail: `loyalty ${signed(e.by)}`, tone: toneOf(e.by) }
    }
    case 'join': {
      s.officers.push({ ...e.officer, deeds: [], status: 'serving', heldForDragonId: null })
      return { label: e.officer.name, detail: 'joins the wing', tone: 'good' }
    }
    case 'leave': {
      const o = officer(s, r(e.officer))
      o.status = 'gone'
      o.heldForDragonId = null
      return { label: o.name, detail: 'leaves the wing', tone: 'bad' }
    }
    case 'hold': {
      const o = officer(s, r(e.officer))
      const d = dragon(s, r(e.dragon))
      o.heldForDragonId = d.id
      return { label: o.name, detail: `held for ${d.name}`, tone: 'neutral' }
    }
    case 'release': {
      const o = officer(s, r(e.officer))
      o.heldForDragonId = null
      return { label: o.name, detail: 'no longer held', tone: 'neutral' }
    }
    case 'mend': {
      const d = dragon(s, r(e.dragon))
      d.mendingUntil = s.turn + e.turns
      return { label: d.name, detail: `mending for ${e.turns} turns`, tone: 'bad' }
    }
    case 'away': {
      const d = dragon(s, r(e.dragon))
      d.awayUntil = Math.max(d.awayUntil ?? 0, s.turn + e.turns)
      return { label: d.name, detail: `away for ${e.turns} turns`, tone: 'bad' }
    }
    case 'queue': {
      s.queue.push({ event: e.event, onTurn: s.turn + e.inTurns, slots: { ...slots } })
      return null
    }
    case 'flag': {
      s.flags[e.key] = e.value
      return null
    }
    case 'listEdge': {
      s.listEdge += e.by
      return { label: 'The next list', detail: `${signed(e.by)} for your candidate`, tone: toneOf(e.by) }
    }
  }
}

export function applyEffects(s: GameState, effects: Effect[], slots: Slots): Change[] {
  return effects.flatMap((e) => applyOne(s, e, slots) ?? [])
}

export function previewEffects(s: GameState, effects: Effect[], slots: Slots): Change[] {
  const visible = effects.filter((e) => !('hidden' in e && e.hidden))
  return applyEffects(structuredClone(s), visible, slots)
}
