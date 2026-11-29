import { pathToFileURL } from 'node:url'
import {
  acceptOrder,
  callPreview,
  choose,
  continueTurn,
  currentView,
  declineOrder,
  eligibleCandidates,
  giftPreview,
  holdPreview,
  listAdvance,
  listCall,
  listClaim,
  listGift,
  listHold,
  listSpeak,
  listStanding,
  newMission,
  orderOdds,
  orderView,
  putForward,
  speakPreview,
} from '../src/game/index'
import type { Breed, Change, Dragon, Ending, GameState, OptionView, Tier } from '../src/game/index'

export const BOTS = ['steady', 'reckless', 'timid', 'random', 'courtier'] as const
export type BotName = (typeof BOTS)[number]

export interface Run {
  ending: Ending | 'stuck'
  turns: number
  eggsByList: Record<number, Breed | null>
  dragons: number
  accepted: number
  longShots: number
  declined: number
  caughtShort: number
  high: number
  low: number
  lost: number
}

const POWER: Record<Breed, number> = { winchester: 1, greyling: 1, greyCopper: 2, yellowReaper: 3 }
const TURN_CAP = 200

function botRng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Bot {
  name: BotName
  rand: () => number
  figureWeight: number
}

const pickOf = <T>(b: Bot, xs: T[]): T => xs[Math.floor(b.rand() * xs.length)]

const TIER_VALUE: Record<number, number> = { [-3]: -9, [-2]: -7, [-1]: -4.5, 0: 0, 1: 2, 2: 3.5, 3: 4.5 }

function parseTiers(detail: string): [number, number] | null {
  const m = /^([+-]?\d) → ([+-]?\d)$/.exec(detail)
  return m ? [Number(m[1]), Number(m[2])] : null
}

function changeValue(s: GameState, b: Bot, c: Change): number {
  const n = Number(/[+-]?\d+/.exec(c.detail)?.[0] ?? 0)
  if (c.label === 'Renown') return n
  if (c.label === 'Coin') return n * 0.1
  if (c.label === 'The next list') return 2 * n * b.figureWeight
  if (s.figures.some((f) => f.name === c.label)) {
    const t = parseTiers(c.detail)
    if (t) return b.figureWeight * (TIER_VALUE[t[1]] - TIER_VALUE[t[0]])
    if (c.detail === 'strained') return -1 * b.figureWeight
    if (c.detail === 'served') return 0.5 * b.figureWeight
    return 0
  }
  const o = s.officers.find((x) => x.name === c.label)
  if (o) {
    if (c.detail.startsWith('record')) return n
    if (c.detail.startsWith('loyalty')) return o.loyalty + n <= -2 ? -6 : 0.6 * n
    if (c.detail === 'leaves the wing') return -6
    if (c.detail === 'joins the wing') return 1
    return 0
  }
  if (s.dragons.some((d) => d.name === c.label) && c.detail.startsWith('mending')) return -0.8 * n
  return 0
}

function chooseEvent(s: GameState, b: Bot): void {
  const options = currentView(s)!.options.filter((o) => o.available)
  if (b.name === 'random') return choose(s, pickOf(b, options).id)
  const score = (o: OptionView) => o.changes.reduce((n, c) => n + changeValue(s, b, c), 0)
  const best = options.reduce((x, y) => (score(y) > score(x) ? y : x))
  choose(s, best.id)
}

function strongest(free: Dragon[], n: number): Dragon[] {
  return [...free].sort((a, b) => POWER[b.breed] - POWER[a.breed]).slice(0, n)
}

function decideOrder(s: GameState, b: Bot, run: Run): void {
  const v = orderView(s)!
  const c = s.current
  if (c?.kind !== 'order') throw new Error('no order')
  if (v.freeDragons.length < v.dragons) {
    run.caughtShort++
    run.declined++
    return declineOrder(s)
  }
  const sent = b.name === 'random'
    ? [...v.freeDragons].sort(() => b.rand() - 0.5).slice(0, v.dragons)
    : strongest(v.freeDragons, v.dragons)
  const ids = sent.map((d) => d.id)
  const bare = orderOdds(s, c.templateId, ids, null)
  const woundsOnly = bare.atStake === 'wounds and time'
  let rider: string | null = null
  if (v.riders.length > 0) {
    if (b.name === 'random') rider = b.rand() < 0.5 ? pickOf(b, v.riders).id : null
    else if (woundsOnly || b.name === 'reckless') {
      rider = [...v.riders].sort((x, y) => y.record - x.record || y.skill - x.skill)[0].id
    }
  }
  const p = orderOdds(s, c.templateId, ids, rider).success
  const take =
    b.name === 'reckless'
      ? true
      : b.name === 'timid'
        ? p >= 0.85
        : b.name === 'random'
          ? b.rand() < 0.5
          : b.name === 'courtier'
            ? v.asker
              ? p >= 0.5
              : p >= 0.85 && woundsOnly
            : p >= 0.65
  if (take) {
    run.accepted++
    if (p < 0.65) run.longShots++
    return acceptOrder(s, ids, rider)
  }
  run.declined++
  declineOrder(s)
}

function chooseCandidate(s: GameState, b: Bot): void {
  const eligible = eligibleCandidates(s)
  if (eligible.length === 0) return putForward(s, null)
  if (b.name === 'random') return putForward(s, pickOf(b, eligible).id)
  const best = [...eligible].sort((x, y) => y.record - x.record || y.skill - x.skill)[0]
  putForward(s, best.id)
}

type Move = { kind: 'call'; id: string } | { kind: 'speak' } | { kind: 'gift' } | { kind: 'hold' }

function play(s: GameState, m: Move): void {
  if (m.kind === 'call') listCall(s, m.id)
  else if (m.kind === 'speak') listSpeak(s)
  else if (m.kind === 'gift') listGift(s)
  else listHold(s)
}

function gainsEgg(s: GameState, m: Move): boolean {
  const t = structuredClone(s)
  play(t, m)
  const l = t.list!
  return l.stage === 'claim' || l.won !== null
}

function listMoves(s: GameState): { free: Move[]; fresh: Move[]; spent: Move[] } {
  const free: Move[] = []
  const fresh: Move[] = []
  const spent: Move[] = []
  const figures = [...s.figures].sort((a, b) => b.tier - a.tier)
  for (const f of figures) {
    const p = callPreview(s, f.id)
    if (!p.available) continue
    const m: Move = { kind: 'call', id: f.id }
    if (p.after !== f.tier) spent.push(m)
    else if (f.tier === 1 && !/kin/.test(p.note)) fresh.push(m)
    else free.push(m)
  }
  if (speakPreview(s).available) spent.push({ kind: 'speak' })
  if (giftPreview(s).available) fresh.unshift({ kind: 'gift' })
  return { free, fresh, spent }
}

function listTurn(s: GameState, b: Bot): void {
  const l = s.list!
  if (b.name === 'random') {
    const all: Move[] = [
      ...s.figures.filter((f) => callPreview(s, f.id).available).map((f): Move => ({ kind: 'call', id: f.id })),
      ...(speakPreview(s).available ? [{ kind: 'speak' } as Move] : []),
      ...(giftPreview(s).available ? [{ kind: 'gift' } as Move] : []),
      ...(holdPreview(s).available ? [{ kind: 'hold' } as Move] : []),
    ]
    return play(s, pickOf(b, all))
  }
  const { free, fresh, spent } = listMoves(s)
  const last = l.round === l.rounds
  if (!holdPreview(s).available) return play(s, [...free, ...fresh, ...spent][0])
  if (!last) return play(s, free[0] ?? { kind: 'hold' })
  if (listStanding(s).inReach) return play(s, free[0] ?? { kind: 'hold' })
  for (const m of [...free, ...fresh, ...spent]) if (gainsEgg(s, m)) return play(s, m)
  play(s, free[0] ?? { kind: 'hold' })
}

function claim(s: GameState, b: Bot): void {
  const left = listStanding(s).eggsLeft
  const breed = b.name === 'random' ? pickOf(b, left) : left.reduce((x, y) => (POWER[y] > POWER[x] ? y : x))
  listClaim(s, breed)
}

export function runBot(name: BotName, seed: number, trace?: (line: string, s: GameState) => void): Run {
  const b: Bot = { name, rand: botRng(seed), figureWeight: name === 'courtier' ? 3 : 1 }
  const s = newMission(seed)
  const run: Run = {
    ending: 'stuck',
    turns: 0,
    eggsByList: {},
    dragons: 0,
    accepted: 0,
    longShots: 0,
    declined: 0,
    caughtShort: 0,
    high: 0,
    low: 0,
    lost: 0,
  }
  while (s.phase !== 'ended' && s.turn <= TURN_CAP) {
    if (s.phase === 'result') {
      trace?.(
        `t${s.turn} renown ${s.renown} expect ${s.expectation.toFixed(1)} under ${s.underFor} coin ${s.coin} free ${s.dragons.filter((d) => (d.awayUntil ?? 0) <= s.turn && (d.mendingUntil ?? 0) <= s.turn).length}/${s.dragons.length} | ${s.result?.title}: ${s.result?.changes.map((c) => `${c.label} ${c.detail}`).join(', ')}${s.reports.map((r) => ` || ${r.title}: ${r.changes.map((c) => `${c.label} ${c.detail}`).join(', ')}`).join('')}`,
        s,
      )
      continueTurn(s)
    } else if (s.phase === 'list') {
      const l = s.list!
      if (l.stage === 'player') listTurn(s, b)
      else if (l.stage === 'claim') claim(s, b)
      else {
        if (l.stage === 'done') run.eggsByList[l.number] = l.won
        listAdvance(s)
      }
    } else if (s.current?.kind === 'event') {
      chooseEvent(s, b)
    } else if (s.current?.kind === 'order') {
      decideOrder(s, b, run)
    } else if (s.current?.kind === 'putForward') {
      const number = s.nextList.number
      chooseCandidate(s, b)
      if (!s.list) run.eggsByList[number] = null
    } else {
      throw new Error(`stuck at turn ${s.turn}`)
    }
  }
  run.ending = s.ending ?? 'stuck'
  run.turns = s.turn
  run.dragons = s.dragons.length
  run.high = s.figures.filter((f) => f.tier >= (2 as Tier)).length
  run.low = s.figures.filter((f) => f.tier <= (-2 as Tier)).length
  run.lost = s.officers.filter((o) => o.status !== 'serving').length
  return run
}

const pct = (n: number, d: number) => (d === 0 ? '  -' : `${Math.round((100 * n) / d)}%`.padStart(4))
const avg = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '-')
const median = (xs: number[]) => {
  const ys = [...xs].sort((a, b) => a - b)
  return ys.length ? ys[Math.floor(ys.length / 2)] : 0
}

export function summarise(name: BotName, runs: Run[]): string[] {
  const n = runs.length
  const count = (e: Run['ending']) => runs.filter((r) => r.ending === e).length
  const lists = [1, 2, 3, 4].map((k) => {
    const reached = runs.filter((r) => k in r.eggsByList)
    const won = reached.filter((r) => r.eggsByList[k] !== null).length
    return `L${k} ${pct(won, reached.length)} of ${String(reached.length).padStart(3)} (${pct(won, n)} all)`
  })
  const dragons = [0, 1, 2, 3].map((k) => `${k}:${pct(runs.filter((r) => r.dragons === k).length, n)}`)
  return [
    `${name.padEnd(9)} win ${pct(count('promoted'), n)}  relieved ${pct(count('relieved'), n)}  wing-lost ${pct(count('wing-lost'), n)}  stuck ${pct(count('stuck'), n)}  median turns ${median(runs.map((r) => r.turns))} (won ${median(runs.filter((r) => r.ending === 'promoted').map((r) => r.turns))}, max ${Math.max(...runs.map((r) => r.turns))})`,
    `          eggs  ${lists.join('  ')}`,
    `          dragons at end ${dragons.join(' ')}  won by turn 20 ${pct(runs.filter((r) => r.ending === 'promoted' && r.turns <= 20).length, n)}  relieved before 20 ${pct(runs.filter((r) => r.ending === 'relieved' && r.turns < 20).length, n)}, 25 ${pct(runs.filter((r) => r.ending === 'relieved' && r.turns < 25).length, n)}`,
    `          orders accepted ${avg(runs.map((r) => r.accepted))} (under 65% ${avg(runs.map((r) => r.longShots))}) declined ${avg(runs.map((r) => r.declined))} caught short ${avg(runs.map((r) => r.caughtShort))}  figures at +2+ ${avg(runs.map((r) => r.high))} at -2- ${avg(runs.map((r) => r.low))}  officers lost ${avg(runs.map((r) => r.lost))}`,
  ]
}

function main(): void {
  if (process.argv[2] === 'trace') {
    const r = runBot(process.argv[3] as BotName, Number(process.argv[4] ?? 1), (line) => console.log(line))
    return console.log(JSON.stringify(r))
  }
  const n = Number(process.argv[2] ?? 500)
  const from = Number(process.argv[3] ?? 1)
  for (const name of BOTS) {
    const runs = Array.from({ length: n }, (_, i) => runBot(name, from + i))
    console.log(summarise(name, runs).join('\n'))
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
