import { ALL_EVENTS } from '../src/game/content/events'
import { baseState, officer } from '../src/game/state'
const s = baseState(1)
s.turn = 16
s.renown = 22
s.coin = 60
officer(s, 'reeve').rank = 'captain'
officer(s, 'edmund').rank = 'captain'
s.dragons.push({ id: 'dragon-1', name: 'A', breed: 'winchester', captainId: 'reeve', temper: 'proud', awayUntil: null, mendingUntil: null })
s.dragons.push({ id: 'dragon-2', name: 'B', breed: 'greyCopper', captainId: 'edmund', temper: 'proud', awayUntil: null, mendingUntil: null })
for (const f of s.figures) f.tier = 1
const mode = process.argv[2]
for (const e of ALL_EVENTS) {
  let slots: Record<string, string> | null = {}
  try { slots = e.cast ? e.cast(s, (xs) => xs[0]) : {} } catch { slots = null }
  for (const o of e.options) {
    let fx: any[] = []
    try { fx = typeof o.effects === 'function' ? o.effects(structuredClone(s), slots ?? {}) : o.effects } catch { console.log('ERR', e.id, o.id) }
    if (mode === 'renown') {
      const neg = fx.filter((x: any) => (x.by ?? 0) < 0 || ['mend', 'away', 'leave', 'hold', 'queue'].includes(x.t))
      if (neg.length && neg.every((x: any) => x.t === 'renown')) console.log(e.id, o.id, neg.map((x: any) => x.by).join(','), JSON.stringify(o.needs ?? {}), typeof o.effects, slots === null ? 'UNSTAGED' : '')
    } else {
      const raw = typeof o.effects === 'function' ? 'fn' : 'arr'
      for (const x of fx) if (x.t === 'tier' && x.by < 0 && !x.memo) console.log(e.category, e.id, o.id, x.figure, raw)
    }
  }
}
