import { describe, expect, it } from 'vitest'
import { DECLINE_RENOWN, EXPECT_RAMP, FIRST_ORDER_BY, ORDER_DROUGHT, RELIEF_FROM, REFUSALS_PER_STEP } from '../src/game/balance'
import { ALL_EVENTS } from '../src/game/content/events'
import { ALL_ORDERS } from '../src/game/content/orders'
import { EVENTS, choose, currentView, pickNext } from '../src/game/events'
import { applyEffects, previewEffects } from '../src/game/effects'
import { callPreview, listAdvance, listCall, listClaim, listHold, listStanding } from '../src/game/list'
import { ORDERS, declineOrder, orderView } from '../src/game/orders'
import { baseState, dragonStatus, figure, officer, standingRead } from '../src/game/state'
import { continueTurn, creep, newMission, wingWeight } from '../src/game/turn'
import type { EventTemplate, GameState } from '../src/game/types'
import { BOTS, runBot } from '../scripts/simulate'

function wing(seed = 1): GameState {
  const s = baseState(seed)
  s.turn = 20
  s.renown = 30
  s.nextList = { onTurn: 40, number: 2, eggs: ['winchester'] }
  officer(s, 'reeve').rank = 'captain'
  s.dragons.push({ id: 'd1', name: 'Alacritas', breed: 'winchester', captainId: 'reeve', temper: 'proud', awayUntil: null, mendingUntil: null })
  return s
}

const offer = (s: GameState, id: string) => {
  s.current = { kind: 'order', templateId: id, askerId: ORDERS[id].asker === 'patron' ? 'harcourt' : null }
  s.phase = 'event'
}

const renownCost = (s: GameState) =>
  -Number(orderView(s)!.declineCost.find((c) => c.label === 'Renown')?.detail ?? 0)

describe('saying no to the Admiralty', () => {
  it('costs more the more the order mattered', () => {
    for (let i = 1; i < DECLINE_RENOWN.length; i++) expect(DECLINE_RENOWN[i]).toBeGreaterThan(DECLINE_RENOWN[i - 1])
    const costs = ['despatch', 'signals', 'battery', 'decoy'].map((id) => {
      const s = wing()
      offer(s, id)
      return renownCost(s)
    })
    expect(costs).toEqual(DECLINE_RENOWN)
  })

  it('costs an Admiralty figure a step on every second refusal, as the preview says', () => {
    const s = wing()
    const steps: boolean[] = []
    const admiralty = () => s.figures.filter((f) => f.role === 'admiralty')
    const sum = () => admiralty().reduce((n, f) => n + f.tier, 0)
    for (let n = 1; n <= 4; n++) {
      offer(s, 'despatch')
      const names = admiralty().map((f) => f.name)
      const shown = orderView(s)!.declineCost.some((c) => names.includes(c.label))
      const before = sum()
      declineOrder(s)
      expect(sum() < before, `refusal ${n}`).toBe(shown)
      steps.push(shown)
      s.phase = 'event'
    }
    expect(steps).toEqual([1, 2, 3, 4].map((n) => n % REFUSALS_PER_STEP === 0))
    expect(admiralty().flatMap((f) => f.memory)).toContain('you turned down the Admiralty’s orders')
  })

  it('lets a lone courier on slight work fall short, and a cautious bot rarely win', () => {
    expect(BOTS).toContain('cautious')
    const runs = Array.from({ length: 60 }, (_, i) => runBot('cautious', i + 1))
    expect(runs.filter((r) => r.ending === 'promoted').length / runs.length).toBeLessThan(0.25)
    expect(runs.every((r) => r.taken.fair + r.taken.grave + r.taken.desperate === 0)).toBe(true)
  })
})

describe('the opening and the pace of orders', () => {
  it('flies a first order the courier can manage by turn 4', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = runBot('steady', seed)
      expect(r.firstFlown, `seed ${seed}`).not.toBeNull()
      expect(r.firstFlown!, `seed ${seed}`).toBeLessThanOrEqual(FIRST_ORDER_BY)
    }
  })

  it('varies the early events by seed', () => {
    const early = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      const s = newMission(seed)
      choose(s, 'reeve')
      for (let i = 0; i < 400 && s.turn <= 7; i++) {
        if (s.phase === 'result') continueTurn(s)
        else if (s.phase === 'list') {
          const l = s.list!
          if (l.stage === 'player') {
            const f = s.figures.find((x) => callPreview(s, x.id).available)
            if (f) listCall(s, f.id)
            else listHold(s)
          } else if (l.stage === 'claim') listClaim(s, listStanding(s).eggsLeft[0])
          else listAdvance(s)
        } else if (s.current?.kind === 'event') {
          if (s.turn >= 3) early.add(s.current.templateId)
          choose(s, currentView(s)!.options.find((o) => o.available)!.id)
        } else if (s.current?.kind === 'order') declineOrder(s)
      }
    }
    expect(early.size).toBeGreaterThanOrEqual(10)
  })

  it('brings an order after a dry spell while a dragon is free', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = wing(seed)
      s.seen['order:earlier'] = s.turn - ORDER_DROUGHT - 1
      pickNext(s)
      expect(s.current?.kind, `seed ${seed}`).toBe('order')
    }
  })
})

describe('changes that change nothing', () => {
  it('are not shown in a preview or a report', () => {
    const s = wing()
    figure(s, 'fane').tier = -3
    s.renown = 0
    const effects = [{ t: 'tier' as const, figure: 'fane', by: -1 }, { t: 'renown' as const, by: -2 }]
    expect(previewEffects(s, effects, {})).toEqual([])
    expect(applyEffects(s, effects, {})).toEqual([])
  })

  it('price an option in renown only while renown can cover it', () => {
    const t: EventTemplate = {
      id: 'test-renown-price',
      category: 'society',
      title: 'A Test',
      body: 'A test. Of renown.',
      options: [
        { id: 'pay', label: 'Pay', needs: { renown: 2 }, effects: [{ t: 'renown', by: -2 }], result: 'Paid in renown, as it should be.' },
        { id: 'not', label: 'Not', effects: [], result: 'Nothing paid, nothing gained here.' },
      ],
    }
    EVENTS[t.id] = t
    const s = wing()
    s.renown = 1
    s.current = { kind: 'event', templateId: t.id, slots: {} }
    s.phase = 'event'
    const pay = currentView(s)!.options[0]
    expect(pay).toMatchObject({ available: false, reason: 'Needs 2 renown', lock: 'renown' })
    expect(pay.changes).toEqual([{ label: 'Renown', detail: '-2', tone: 'bad' }])
    expect(() => choose(s, 'pay')).toThrow('Needs 2 renown')
    delete EVENTS[t.id]
  })
})

describe('memory at the list', () => {
  it('gives every option that lowers a figure in society and favours a memo of its own', () => {
    const s = wing()
    s.coin = 60
    officer(s, 'edmund').rank = 'captain'
    s.dragons.push({ id: 'd2', name: 'Pertinax', breed: 'greyCopper', captainId: 'edmund', temper: 'proud', awayUntil: null, mendingUntil: null })
    for (const f of s.figures) f.tier = 1
    const missing: string[] = []
    for (const e of ALL_EVENTS.filter((x) => x.category === 'society' || x.category === 'favour')) {
      const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
      if (!slots) continue
      for (const o of e.options) {
        const effects = typeof o.effects === 'function' ? o.effects(structuredClone(s), slots) : o.effects
        for (const x of effects) {
          if (x.t === 'tier' && x.by < 0) {
            if (!x.memo?.startsWith('you ')) missing.push(`${e.id}/${o.id}`)
          }
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('never remembers an event by its title', () => {
    for (const e of ALL_EVENTS.filter((x) => x.category !== 'opening')) {
      const s = wing()
      s.coin = 60
      for (const f of s.figures) f.tier = 0
      const slots = e.cast ? e.cast(s, (xs) => xs[0]) : {}
      if (!slots) continue
      for (const o of e.options) {
        const t = structuredClone(s)
        t.current = { kind: 'event', templateId: e.id, slots }
        t.phase = 'event'
        const view = currentView(t)!
        const title = view.title.replace(/^(The|A|An) /, '').toLowerCase()
        if (!view.options.find((x) => x.id === o.id)!.available) continue
        choose(t, o.id)
        for (const f of t.figures) {
          for (const line of f.memory) {
            expect(line, `${e.id}/${o.id}`).not.toMatch(/in the matter of/)
            if (title.split(' ').length >= 3) expect(line.toLowerCase(), `${e.id}/${o.id}`).not.toContain(title)
          }
        }
      }
    }
  })
})

describe('away is not wounded', () => {
  it('says away for an absence and mending only for a wound', () => {
    const s = wing()
    expect(applyEffects(s, [{ t: 'away', dragon: 'd1', turns: 3 }], {})).toEqual([
      { label: 'Alacritas', detail: 'away for 3 turns', tone: 'bad' },
    ])
    expect(dragonStatus(s, 'd1')).toEqual({ state: 'away', until: 23 })
    const t = wing()
    applyEffects(t, [{ t: 'mend', dragon: 'd1', turns: 3 }], {})
    expect(dragonStatus(t, 'd1')).toEqual({ state: 'mending', until: 23 })
  })

  it('uses absence for the events that send a dragon away unhurt', () => {
    const away = (id: string, opt: string) => {
      const o = EVENTS[id].options.find((x) => x.id === opt)!
      return (o.effects as { t: string }[]).map((x) => x.t)
    }
    expect(away('dragons-share', 'crown')).toContain('away')
    expect(away('lordship-inspects', 'rebuke')).toContain('away')
    expect(away('sneeze', 'rest')).toContain('mend')
  })
})

describe('the standing read', () => {
  it('is calm before anything is expected', () => {
    const s = wing()
    s.turn = 6
    s.renown = 1
    s.expectation = 0.1
    expect(standingRead(s).word).toBe('unremarked')
    s.turn = RELIEF_FROM
    expect(standingRead(s).word).toBe('watched')
  })

  it('raises what is expected of a bigger wing over several turns, not at once', () => {
    const s = wing()
    const before = creep(s)
    s.dragons.push({ id: 'd2', name: 'Pertinax', breed: 'yellowReaper', captainId: 'edmund', temper: 'proud', awayUntil: null, mendingUntil: null, since: s.turn })
    expect(wingWeight(s)).toBe(1)
    expect(creep(s)).toBe(before)
    s.turn += EXPECT_RAMP / 2
    expect(wingWeight(s)).toBeCloseTo(1.5)
    s.turn += EXPECT_RAMP
    expect(wingWeight(s)).toBe(2)
    expect(creep(s)).toBeGreaterThan(before)
  })
})

describe('order bodies', () => {
  it('name the danger their stakes put people or the dragon in', () => {
    for (const o of ALL_ORDERS) {
      if (o.stakes === 'officer') expect(o.body, o.id).toMatch(/officer/i)
      if (o.stakes === 'dragon') expect(o.body, o.id).toMatch(/may be lost|may not come back/i)
    }
  })
})
