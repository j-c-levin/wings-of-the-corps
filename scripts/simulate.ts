import { pathToFileURL } from 'node:url'
import {
  acceptOrder,
  breedView,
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
  standingRead,
  turnsToList,
} from '../src/game/index'
import type { Breed, Change, Ending, GameState, OptionView, Tier } from '../src/game/index'

export const BOTS = ['steady', 'reckless', 'timid', 'cautious', 'random', 'courtier', 'sitter'] as const
type BotName = (typeof BOTS)[number]

interface Run {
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
  bites: number
  killed: number
  dragonsLost: number
  coin: number
  priced: number
  affordable: number
  orderRenown: number
  delivered: number
  offers: Record<string, number>
  taken: Record<string, number>
  firstFlown: number | null
  orderTurns: number
  eventTurns: number
}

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
  if (c.label === 'Coin') return n * (s.coin + n >= 20 ? 0.04 : 0.1)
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
  if (s.dragons.some((d) => d.name === c.label) && /^(mending|away) for/.test(c.detail)) return -0.8 * n
  return 0
}

function chooseEvent(s: GameState, b: Bot, run: Run): void {
  const all = currentView(s)!.options
  const prices = all.filter((o) => o.price !== null && o.price >= 20 && o.price <= 30)
  if (prices.length) {
    run.priced++
    if (prices.some((o) => o.available)) run.affordable++
  }
  const options = all.filter((o) => o.available)
  if (b.name === 'random') return choose(s, pickOf(b, options).id)
  const renownOf = (o: OptionView) =>
    o.changes.filter((c) => c.label === 'Renown').reduce((n, c) => n + Number(c.detail), 0)
  const value = (o: OptionView) => o.changes.reduce((n, c) => n + changeValue(s, b, c), 0)
  const score = (o: OptionView) => (b.name === 'sitter' ? renownOf(o) * 100 + value(o) : value(o))
  const best = options.reduce((x, y) => (score(y) > score(x) ? y : x))
  choose(s, best.id)
}

const num = (detail: string) => Number(/[+-]?\d+/.exec(detail)?.[0] ?? 0)

function renownIn(changes: Change[]): number {
  return changes.filter((c) => c.label === 'Renown').reduce((n, c) => n + num(c.detail), 0)
}

function declineValue(s: GameState, b: Bot, changes: Change[]): number {
  return changes.reduce((n, c) => n + changeValue(s, b, c), 0)
}

const oneIn = (detail: string) => {
  const m = /\(1 in (\d+)\)/.exec(detail)
  return m ? 1 / Number(m[1]) : 0
}

interface Exposure {
  renown: number
  groundTurns: number
  rider: number
  captain: number
  dragon: number
}

function exposure(changes: Change[]): Exposure {
  const e: Exposure = { renown: 0, groundTurns: 0, rider: 0, captain: 0, dragon: 0 }
  for (const c of changes) {
    if (c.label === 'Renown') e.renown = -num(c.detail)
    const g = /grounded (\d+) to (\d+)/.exec(c.detail)
    if (g) e.groundTurns = (Number(g[1]) + Number(g[2])) / 2
    if (c.label === 'Each officer aboard') e.rider = e.captain = oneIn(c.detail)
    if (/dragon$/i.test(c.label) && /may be lost/.test(c.detail)) e.dragon = oneIn(c.detail)
  }
  return e
}

const heir = (s: GameState, dragonId: string) => s.officers.some((o) => o.status === 'serving' && o.heldForDragonId === dragonId)

function canLoseDragon(s: GameState, ids: string[], e: Exposure): boolean {
  return e.dragon > 0 || (e.captain > 0 && ids.some((id) => !heir(s, id)))
}

const listWithin = (s: GameState, turns: number) => {
  const n = turnsToList(s)
  return n !== null && n <= turns
}

const DRAGON_VALUE = 8, OFFICER_VALUE = 2, IDLE_TURN = 1, SPARED_TURN = 0.3
const STEADY_FLOOR = 0.35

function steadyTakes(s: GameState, b: Bot, ids: string[], rider: string | null, p: number): boolean {
  const v = orderView(s)!
  const e = exposure(v.failCost)
  const wing = s.dragons.length
  if (p < STEADY_FLOOR || (wing === 1 && canLoseDragon(s, ids, e))) return false
  const others = v.freeDragons.length - ids.length
  const word = standingRead(s).word
  const pressed = word === 'in danger' || word === 'patience nearly spent'
  const dragonValue = DRAGON_VALUE / (wing >= 3 ? 2 : 1)
  const gain = renownIn(v.gain) + (v.asker ? 2 * b.figureWeight : 0)
  const fail = e.renown + (v.asker ? 3 * b.figureWeight : 0)
  const ground = ids.length * e.groundTurns * (others > 0 ? SPARED_TURN : IDLE_TURN)
  const captains = ids.reduce((n, id) => n + e.captain * (OFFICER_VALUE + (heir(s, id) ? 0 : dragonValue)), 0)
  const bodies = ground + captains + (rider ? e.rider * OFFICER_VALUE : 0) + e.dragon * dragonValue
  const urgency = pressed ? 1.6 : 1
  const accept = p * gain * urgency - (1 - p) * (fail + bodies)
  return accept > declineValue(s, b, v.declineCost)
}

function chooseRider(s: GameState, b: Bot, atStake: string, riders: GameState['officers']): string | null {
  if (riders.length === 0) return null
  if (b.name === 'random') return b.rand() < 0.5 ? pickOf(b, riders).id : null
  const best = [...riders].sort((x, y) => y.record - x.record || y.skill - x.skill)[0].id
  if (b.name === 'reckless' || atStake === 'wounds and time') return best
  return b.name === 'steady' && listWithin(s, 10) ? best : null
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
  const ids =
    b.name === 'random'
      ? pickOf(b, v.choices).dragonIds
      : v.choices.find((x) => x.best)!.dragonIds
  const bare = orderOdds(s, c.templateId, ids, null)
  run.offers[bare.word]++
  const woundsOnly = bare.atStake === 'wounds and time'
  const rider = chooseRider(s, b, bare.atStake, v.riders)
  const odds = orderOdds(s, c.templateId, ids, rider)
  const p = odds.success
  const take =
    b.name === 'sitter'
      ? false
      : b.name === 'reckless'
        ? true
        : b.name === 'timid'
          ? p >= 0.85
          : b.name === 'cautious'
            ? odds.word === 'slight' && woundsOnly
          : b.name === 'random'
            ? b.rand() < 0.5
            : b.name === 'courtier'
              ? v.asker
                ? p >= 0.5
                : p >= 0.85 && woundsOnly
              : steadyTakes(s, b, ids, rider, p)
  if (take) {
    run.firstFlown ??= s.turn
    run.accepted++
    run.taken[odds.word]++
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

interface Priced {
  move: Move
  lift: number
  cost: number
}

function listMoves(s: GameState): Priced[] {
  const moves: Priced[] = []
  for (const f of s.figures) {
    const p = callPreview(s, f.id)
    if (!p.available) continue
    const cost = p.after !== f.tier ? 3 : f.tier === 1 && !/kin/.test(p.note) ? 1 : 0
    moves.push({ move: { kind: 'call', id: f.id }, lift: p.lift, cost })
  }
  const gift = giftPreview(s)
  if (gift.available) moves.push({ move: { kind: 'gift' }, lift: gift.lift, cost: 1.5 })
  const speak = speakPreview(s)
  if (speak.available) moves.push({ move: { kind: 'speak' }, lift: speak.lift, cost: 2 })
  return moves.sort((a, b) => a.cost - b.cost || b.lift - a.lift)
}

function gapToEgg(s: GameState): number {
  const l = s.list!
  const { position, eggsLeft } = listStanding(s)
  const above = l.candidates.slice(0, position - 1).filter((c) => c.claimed).length
  const last = l.candidates[eggsLeft.length + above - 1]
  if (!last) return Infinity
  return last.score - l.candidates[position - 1].score + 1
}

const bestLifts = (moves: Priced[], n: number) =>
  [...moves].sort((a, b) => b.lift - a.lift).slice(0, n).reduce((sum, m) => sum + m.lift, 0)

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
  const moves = listMoves(s)
  if (!holdPreview(s).available) return play(s, moves[0].move)
  const free = moves.filter((m) => m.cost === 0).sort((a, c) => c.lift - a.lift)[0]
  const fallback = free?.move ?? { kind: 'hold' }
  if (listStanding(s).inReach) return play(s, fallback)
  const gap = gapToEgg(s)
  const roundsLeft = l.rounds - l.round + 1
  if (bestLifts(moves, roundsLeft) < gap || free) return play(s, fallback)
  if (bestLifts(moves, roundsLeft - 1) >= gap) return listHold(s)
  const now = moves.find((m) => m.lift + bestLifts(moves.filter((x) => x !== m), roundsLeft - 1) >= gap)
  play(s, now?.move ?? fallback)
}

function claim(s: GameState, b: Bot): void {
  const left = listStanding(s).eggsLeft
  const breed = b.name === 'random' ? pickOf(b, left) : left.reduce((x, y) => (breedView(y).power > breedView(x).power ? y : x))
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
    bites: 0,
    killed: 0,
    dragonsLost: 0,
    coin: 0,
    priced: 0,
    affordable: 0,
    orderRenown: 0,
    delivered: 0,
    offers: { slight: 0, fair: 0, grave: 0, desperate: 0 },
    taken: { slight: 0, fair: 0, grave: 0, desperate: 0 },
    firstFlown: null,
    orderTurns: 0,
    eventTurns: 0,
  }
  while (s.phase !== 'ended' && s.turn <= TURN_CAP) {
    if (s.phase === 'result') {
      trace?.(
        `t${s.turn} renown ${s.renown} expect ${s.expectation.toFixed(1)} under ${s.underFor} coin ${s.coin} free ${s.dragons.filter((d) => (d.awayUntil ?? 0) <= s.turn && (d.mendingUntil ?? 0) <= s.turn).length}/${s.dragons.length} | ${s.result?.title}: ${s.result?.changes.map((c) => `${c.label} ${c.detail}`).join(', ')}${s.reports.map((r) => ` || ${r.title}: ${r.changes.map((c) => `${c.label} ${c.detail}`).join(', ')}`).join('')}`,
        s,
      )
      continueTurn(s)
      const back = s.reports.flatMap((r) => r.changes)
      run.bites += back.filter((c) => c.detail.startsWith('mending') || c.detail === 'killed' || c.detail === 'lost').length
      run.killed += back.filter((c) => c.detail === 'killed').length
      run.dragonsLost += back.filter((c) => c.detail === 'lost').length
      for (const r of s.reports) {
        const gained = r.changes.filter((c) => c.label === 'Renown').reduce((n, c) => n + num(c.detail), 0)
        if (gained > 0) {
          run.delivered++
          run.orderRenown += gained
        }
      }
    } else if (s.phase === 'list') {
      const l = s.list!
      if (l.stage === 'player') listTurn(s, b)
      else if (l.stage === 'claim') claim(s, b)
      else {
        if (l.stage === 'done') run.eggsByList[l.number] = l.won
        listAdvance(s)
      }
    } else if (s.current?.kind === 'event') {
      run.eventTurns++
      chooseEvent(s, b, run)
    } else if (s.current?.kind === 'order') {
      run.orderTurns++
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
  run.coin = s.coin
  return run
}

const WORDS = ['slight', 'fair', 'grave', 'desperate']
const pct = (n: number, d: number) => (d === 0 ? '  -' : `${Math.round((100 * n) / d)}%`.padStart(4))
const avg = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '-')
const median = (xs: number[]) => {
  const ys = [...xs].sort((a, b) => a - b)
  return ys.length ? ys[Math.floor(ys.length / 2)] : 0
}

function summarise(name: BotName, runs: Run[]): string[] {
  const n = runs.length
  const count = (e: Run['ending']) => runs.filter((r) => r.ending === e).length
  const won = runs.filter((r) => r.ending === 'promoted')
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
    `          orders accepted ${avg(runs.map((r) => r.accepted))} (under 65% ${avg(runs.map((r) => r.longShots))}) declined ${avg(runs.map((r) => r.declined))} caught short ${avg(runs.map((r) => r.caughtShort))}  figures at +2+ ${avg(runs.map((r) => r.high))} at -2- ${avg(runs.map((r) => r.low))}  officers lost ${avg(runs.map((r) => r.lost))}  bites ${avg(runs.map((r) => r.bites))}`,
    `          offers ${WORDS.map((w) => `${w} ${avg(runs.map((r) => r.offers[w]))}`).join(' ')}  taken ${WORDS.map((w) => `${w} ${avg(runs.map((r) => r.taken[w]))}`).join(' ')}`,
    `          winners with 2+ dragons ${pct(won.filter((r) => r.dragons >= 2).length, won.length)}  first order flown by turn 4 ${pct(runs.filter((r) => r.firstFlown !== null && r.firstFlown <= 4).length, n)}  order share of turns ${avg([runs.reduce((x, r) => x + r.orderTurns, 0) / Math.max(1, runs.reduce((x, r) => x + r.orderTurns + r.eventTurns, 0))].map((x) => x * 100))}%`,
    `          killed ${avg(runs.map((r) => r.killed))} dragons lost ${avg(runs.map((r) => r.dragonsLost))} (either in ${pct(runs.filter((r) => r.killed + r.dragonsLost > 0).length, n)})  delivered ${avg(runs.map((r) => r.delivered))} for ${avg(runs.map((r) => r.orderRenown))} renown (winners ${avg(won.map((r) => r.delivered))} for ${avg(won.map((r) => r.orderRenown))})  coin at end median ${median(runs.map((r) => r.coin))}  20-30 prices affordable ${pct(runs.reduce((x, r) => x + r.affordable, 0), runs.reduce((x, r) => x + r.priced, 0))}`,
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
