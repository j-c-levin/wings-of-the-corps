import {
  CALL_LIFT,
  CALLS_PER_LIST,
  FIELD_BY_LIST,
  GIFT_COST,
  GIFT_LIFT,
  HOSTILE_PUSH,
  JUNIOR_SKILL,
  JUNIORS,
  KIN_BONUS,
  LIST_ROUNDS,
  NO_MORE_LISTS,
  POWER,
  SCRIPTED_FIELD,
  SPEAK_COST,
  SPEAK_LIFT,
} from './balance'
import {
  BREED_NAMES,
  DRAGON_NAMES,
  JUNIOR_POOL,
  OUTSIDER_BACKERS,
  RIVAL_CANDIDATE_NAMES,
  TEMPERS,
} from './content/cast'
import { VOICES, type Voice } from './content/room'
import { GRIEVANCE, MORE_CANDIDATE_NAMES, PUSH_KIN, PUSH_PLAIN } from './remarks'
import { applyEffects } from './effects'
import { LAST_LIST, LAST_LIST_WON, stoodKey } from './flags'
import { int, pick } from './rng'
import { figure, moveTier, officer, scheduleNextList, sitOutList } from './state'
import type { Breed, Candidate, FieldEntry, Figure, GameState, ListMove, ListState, Tier } from './types'

export const ONE_FRIEND = 'You have one friend in this room'

export interface MovePreview {
  available: boolean
  lift: number
  note: string
}

export interface CallPreview extends MovePreview {
  after: Tier
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth']
const ordinal = (n: number) => ORDINALS[n - 1] ?? `${n}th`
const pronoun = (f: Figure) => (f.gender === 'f' ? 'she' : 'he')
const possessive = (f: Figure) => (f.gender === 'f' ? 'her' : 'his')
const objective = (f: Figure) => (f.gender === 'f' ? 'her' : 'him')

function take<T>(s: GameState, xs: T[]): T {
  return xs.splice(int(s, 0, xs.length - 1), 1)[0]
}

const CARDINALS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const cardinal = (n: number) => CARDINALS[n - 1] ?? `${n}`

function voice(s: GameState, l: ListState, kind: Voice, who: string, cand: string): string {
  const said = [...l.moves, ...l.pending].map((m) => m.text)
  const fresh = VOICES[kind].filter((t) => {
    const phrase = t.split('{cand}')[0].replace('{who}', '')
    return !said.some((x) => x.includes(phrase))
  })
  return pick(s, fresh.length ? fresh : VOICES[kind]).replace('{who}', who).replace('{cand}', cand)
}

function running(s: GameState): ListState {
  if (s.phase !== 'list' || !s.list) throw new Error('no list is sitting')
  return s.list
}

function atStage(s: GameState, stage: ListState['stage']): ListState {
  const l = running(s)
  if (l.stage !== stage) throw new Error(`the list is at ${l.stage}, not ${stage}`)
  return l
}

const yours = (l: ListState): Candidate => l.candidates.find((c) => c.isPlayer)!
const positionOf = (l: ListState) => l.candidates.findIndex((c) => c.isPlayer) + 1

function resort(l: ListState): void {
  l.candidates.sort((a, b) => b.score - a.score)
}

function remaining(l: ListState): Breed[] {
  const left = [...l.eggs]
  for (const c of l.candidates) {
    const i = c.claimed ? left.indexOf(c.claimed) : -1
    if (i >= 0) left.splice(i, 1)
  }
  return left
}

const NAMES = [...RIVAL_CANDIDATE_NAMES, ...MORE_CANDIDATE_NAMES]

function enter(s: GameState, backer: string, name?: string): FieldEntry {
  const used = new Set(s.field.map((e) => e.name))
  const free = NAMES.filter((n) => !used.has(n))
  const chosen = name ?? (free.length ? take(s, free) : `Lt. Candidate ${s.field.length + 1}`)
  const e: FieldEntry = { id: `r${s.field.length + 1}`, name: chosen, backer, won: false }
  s.field.push(e)
  return e
}

const rivalBackers = (s: GameState) => s.figures.filter((f) => f.role === 'rival').map((f) => f.name)

function scriptedField(s: GameState): Candidate[] {
  const backers = [...rivalBackers(s), ...OUTSIDER_BACKERS]
  return SCRIPTED_FIELD.map((r, i) => {
    const e = enter(s, backers[i], NAMES[i])
    return { id: e.id, name: e.name, backer: e.backer, score: r.score, isPlayer: false, lifts: [...r.lifts], claimed: null }
  })
}

function randomField(s: GameState, number: number): Candidate[] {
  const table = FIELD_BY_LIST[Math.min(number, 4)]
  const slots = table.size - 1
  const rivals = rivalBackers(s)
  const chosen = rivals.map((b) => s.field.find((e) => !e.won && e.backer === b) ?? enter(s, b))
  const returning = s.field.filter((e) => !e.won && !rivals.includes(e.backer))
  while (chosen.length < slots && returning.length) chosen.push(take(s, returning))
  const outsiders = OUTSIDER_BACKERS.filter((b) => !chosen.some((e) => e.backer === b))
  while (chosen.length < slots) chosen.push(enter(s, take(s, outsiders)))
  return chosen.map((e) => ({
    id: e.id,
    name: e.name,
    backer: e.backer,
    score: int(s, table.open[0], table.open[1]),
    isPlayer: false,
    lifts: Array.from({ length: LIST_ROUNDS }, () => int(s, table.lift[0], table.lift[1])),
    claimed: null,
  }))
}

const article = (title: string) => title.replace(/^(The|A|An) /, (w) => w.toLowerCase())

function remark(s: GameState, l: ListState, f: Figure, cand: Candidate): string {
  const said = new Set([...l.moves, ...l.pending].map((m) => m.text))
  const render = (t: string) => t.replaceAll('{who}', f.name).replaceAll('{cand}', cand.name)
  const grievances = [...f.memory].reverse().flatMap((line) => {
    const prefix = Object.keys(GRIEVANCE).find((p) => line.startsWith(p))
    return prefix ? GRIEVANCE[prefix].map((t) => render(t.replaceAll('{what}', article(line.slice(prefix.length))))) : []
  })
  const named = grievances.filter((t) => !said.has(t))
  if (named.length) return named[0]
  const kin = officer(s, cand.id).kinOf !== null
  const plain = [...PUSH_PLAIN, ...(kin ? PUSH_KIN : [])].map(render)
  const fresh = plain.filter((t) => !said.has(t))
  return pick(s, fresh.length ? fresh : plain)
}

const isKin = (s: GameState, l: ListState, f: Figure) => officer(s, yours(l).id).kinOf === f.id

function fillRoom(s: GameState, l: ListState): void {
  const you = yours(l)
  const round = l.round
  const pending = l.pending
  const kinOf = officer(s, you.id).kinOf
  for (const c of l.candidates) {
    const delta = c.lifts[round - 1] ?? 0
    if (c.isPlayer || delta === 0) continue
    if (round === 1 && s.figures.some((f) => f.name === c.backer && f.tier === 3)) continue
    const text = voice(s, l, delta > 0 ? 'rise' : 'fall', c.backer, c.name)
    pending.push({ round, who: c.backer, text, candidateId: c.id, delta })
  }
  for (const f of s.figures) {
    if (f.id === kinOf) continue
    if (f.tier < 0 && round <= HOSTILE_PUSH[String(f.tier) as keyof typeof HOSTILE_PUSH]) {
      pending.push({ round, who: f.name, text: remark(s, l, f, you), candidateId: you.id, delta: -1 })
    }
  }
  if (round === 1) {
    for (const f of s.figures.filter((x) => x.tier === 3)) {
      const delta = CALL_LIFT[3] + (isKin(s, l, f) ? KIN_BONUS : 0)
      pending.push({ round, who: f.name, text: voice(s, l, 'unasked', f.name, you.name), candidateId: you.id, delta })
    }
  }
}

export function openList(s: GameState): void {
  if (!s.candidateId) throw new Error('no candidate has been put forward')
  const o = officer(s, s.candidateId)
  if (o.status !== 'serving' || o.rank === 'captain' || o.heldForDragonId !== null) {
    throw new Error(`${o.name} cannot stand at the list`)
  }
  const number = s.nextList.number
  const scripted = number === 1
  const you: Candidate = {
    id: o.id,
    name: o.name,
    backer: 'You',
    score: o.record + Math.floor(s.renown / 8) + s.listEdge,
    isPlayer: true,
    lifts: [],
    claimed: null,
  }
  const rivals = scripted ? scriptedField(s) : randomField(s, number)
  const at = scripted ? 4 : rivals.length
  const l: ListState = {
    number,
    scripted,
    eggs: [...s.nextList.eggs],
    candidates: [...rivals.slice(0, at), you, ...rivals.slice(at)],
    round: 1,
    rounds: LIST_ROUNDS,
    stage: 'room',
    moves: [],
    pending: [],
    callsMade: {},
    spoke: false,
    gifted: false,
    won: null,
    account: [],
    changes: [],
  }
  resort(l)
  const eggs = l.eggs.map((b) => BREED_NAMES[b]).join(', ')
  l.account.push(
    `${o.name} stood ${ordinal(positionOf(l))} of ${cardinal(l.candidates.length)} when the names were read, with ${cardinal(l.eggs.length)} eggs on offer: ${eggs}.`,
  )
  fillRoom(s, l)
  s.list = l
  s.current = null
  s.phase = 'list'
}

function applyMove(l: ListState, m: ListMove): void {
  l.candidates.find((c) => c.id === m.candidateId)!.score += m.delta
  l.moves.push(m)
  resort(l)
}

type Terms = CallPreview & { strained: boolean }

function callTerms(f: Figure, calls: number, kin: boolean): Terms {
  const tier = f.tier
  const none = { lift: 0, after: tier, strained: f.strained, available: false }
  if (tier <= 0) return { ...none, note: hostileTerms(f, kin) }
  if (calls >= CALLS_PER_LIST) return { ...none, note: 'Has spoken for you twice already at this list' }
  const lift = CALL_LIFT[tier as 1 | 2 | 3] + (kin ? KIN_BONUS : 0)
  const free = { lift, after: tier, strained: f.strained, available: true }
  if (kin && calls === 0) return { ...free, note: `For ${possessive(f)} own kin: speaks for +${lift}, free once this list` }
  if (tier === 3) return { ...free, note: `Ride or die: speaks for +${lift} at no cost, twice a list` }
  if (tier === 2) {
    return calls === 0
      ? { ...free, note: `Speaks for +${lift} at no cost; a second call at this list drops ${objective(f)} to +1` }
      : { ...free, after: 1, note: `Speaks for +${lift}, then drops to +1: asked twice at one list` }
  }
  return f.strained
    ? { ...free, after: 0, strained: false, note: `Speaks for +${lift}, then slips to 0: asked once already` }
    : { ...free, strained: true, note: `Speaks once for +${lift}; a second time and ${pronoun(f)} slips to 0` }
}

function hostileTerms(f: Figure, kin: boolean): string {
  if (f.tier === 0) return 'Owes you nothing: will neither speak for you nor against you'
  if (kin) return `Hostile, but will not speak against ${possessive(f)} own kin`
  const rounds = Math.min(LIST_ROUNDS, HOSTILE_PUSH[String(f.tier) as keyof typeof HOSTILE_PUSH])
  const when =
    rounds >= LIST_ROUNDS
      ? 'in every round'
      : rounds === 1
        ? 'in round 1'
        : rounds === 2
          ? 'in rounds 1 and 2'
          : `in rounds 1 to ${rounds}`
  return `Speaks against you ${when}: −1${rounds > 1 ? ' each' : ''}`
}

const MEANING: Record<Tier, (f: Figure) => string> = {
  3: () => 'Ride or die. There for you no matter what.',
  2: () => 'Helps in material ways. Can be called on regularly; deeply in your debt.',
  1: (f) => `Will speak up for you: a little support. Called on too often, ${pronoun(f)} slips to 0.`,
  0: () => 'Owes you nothing and gives you nothing.',
  [-1]: () => 'Hostile.',
  [-2]: (f) => `Goes out of ${possessive(f)} way to see you disappointed.`,
  [-3]: (f) => `Will spite you even when it does ${objective(f)} no good.`,
}

function spokeForOwn(l: ListState, f: Figure): boolean {
  const you = yours(l)
  return [...l.moves, ...l.pending].some((m) => m.round === l.round && m.who === f.name && m.candidateId !== you.id)
}

function callOutcome(s: GameState, l: ListState, f: Figure): Terms {
  const terms = callTerms(f, l.callsMade[f.id] ?? 0, isKin(s, l, f))
  if (terms.available && spokeForOwn(l, f)) {
    return { ...terms, lift: 0, available: false, note: `Has spoken for ${possessive(f)} own candidate this round` }
  }
  return terms
}

export function figureRead(s: GameState, figureId: string): { meaning: string; atList: string } {
  const f = figure(s, figureId)
  const l = s.phase === 'list' ? s.list : null
  const kinNow = l ? isKin(s, l, f) : false
  const terms = callTerms(f, l?.callsMade[f.id] ?? 0, kinNow)
  const parts = [terms.note]
  if (f.tier === 3) parts.unshift(`Speaks for you unasked in round 1, +${CALL_LIFT[3] + (kinNow ? KIN_BONUS : 0)}`)
  const kin = s.officers.find((o) => o.kinOf === f.id && o.status === 'serving' && o.rank !== 'captain')
  if (kin && !kinNow) {
    parts.push(
      f.tier > 0
        ? `If you put forward ${kin.name}: +${KIN_BONUS} more, and the first call each list is free`
        : f.tier < 0
          ? `If you put forward ${kin.name}, ${pronoun(f)} holds ${possessive(f)} tongue`
          : `If you put forward ${kin.name}, still nothing while ${pronoun(f)} stands at 0`,
    )
  }
  return { meaning: MEANING[f.tier](f), atList: `${parts.join('. ')}.` }
}

function canCall(s: GameState, l: ListState): boolean {
  return s.figures.some((f) => callOutcome(s, l, f).available)
}

function mustCall(s: GameState, l: ListState): boolean {
  return l.scripted && l.round === l.rounds && Object.keys(l.callsMade).length === 0 && canCall(s, l)
}

function moveBlock(s: GameState): string | null {
  const l = s.list
  if (s.phase !== 'list' || !l) return 'No list is sitting'
  if (l.stage !== 'player') return 'Wait for the room to finish'
  return mustCall(s, l) ? ONE_FRIEND : null
}

export function callPreview(s: GameState, figureId: string): CallPreview {
  const f = figure(s, figureId)
  const l = s.list
  if (s.phase !== 'list' || !l) return { available: false, lift: 0, after: f.tier, note: 'No list is sitting' }
  const { strained: _, ...outcome } = callOutcome(s, l, f)
  if (outcome.available && l.stage !== 'player') return { ...outcome, available: false, note: 'Wait for the room to finish' }
  return outcome
}

export function speakPreview(s: GameState): MovePreview {
  const block = moveBlock(s)
  const lift = SPEAK_LIFT
  if (block) return { available: false, lift, note: block }
  if (s.list!.spoke) return { available: false, lift, note: 'You have spoken once already' }
  if (s.renown < SPEAK_COST) return { available: false, lift, note: `Needs ${SPEAK_COST} renown` }
  return { available: true, lift, note: `Costs ${SPEAK_COST} renown` }
}

export function giftPreview(s: GameState): MovePreview {
  const block = moveBlock(s)
  const lift = GIFT_LIFT
  if (block) return { available: false, lift, note: block }
  if (s.list!.gifted) return { available: false, lift, note: 'You have given once already' }
  if (s.coin < GIFT_COST) return { available: false, lift, note: `Needs ${GIFT_COST} coin` }
  return { available: true, lift, note: `Costs ${GIFT_COST} coin` }
}

export function holdPreview(s: GameState): MovePreview {
  const block = moveBlock(s)
  return block ? { available: false, lift: 0, note: block } : { available: true, lift: 0, note: 'Let the room run' }
}

export function listCall(s: GameState, figureId: string): void {
  const l = atStage(s, 'player')
  const f = figure(s, figureId)
  const o = callOutcome(s, l, f)
  if (!o.available) throw new Error(o.note)
  const you = yours(l)
  if (mustCall(s, l)) {
    l.account.push(`In the last round you had one friend in the room, and you called on ${f.name}.`)
  }
  l.callsMade[f.id] = (l.callsMade[f.id] ?? 0) + 1
  const before = f.tier
  const wasStrained = f.strained
  if (o.after !== before) moveTier(s, f.id, o.after - before)
  f.strained = o.strained
  const cost =
    o.after !== before
      ? `${pronoun(f)} stands at ${signed(o.after)} now`
      : o.strained && !wasStrained
        ? `${pronoun(f)} will not be so easily asked again`
        : 'it cost nothing'
  l.account.push(`In round ${l.round} you called on ${f.name}, who lifted ${you.name} by ${o.lift}; ${cost}.`)
  l.changes.push({
    label: f.name,
    detail: o.after !== before ? `${signed(before)} → ${signed(o.after)}` : o.strained && !wasStrained ? 'strained' : 'called, at no cost',
    tone: o.after !== before || (o.strained && !wasStrained) ? 'bad' : 'neutral',
  })
  f.memory.push(`Spoke for ${you.name} at list ${l.number}`)
  applyMove(l, { round: l.round, who: f.name, text: voice(s, l, 'call', f.name, you.name), candidateId: you.id, delta: o.lift })
  endRound(s, l)
}

export function listSpeak(s: GameState): void {
  const p = speakPreview(s)
  if (!p.available) throw new Error(p.note)
  const l = atStage(s, 'player')
  const you = yours(l)
  l.spoke = true
  l.changes.push(...applyEffects(s, [{ t: 'renown', by: -SPEAK_COST }], {}))
  l.account.push(`In round ${l.round} you spoke for ${you.name} yourself, at a cost of ${SPEAK_COST} renown.`)
  applyMove(l, { round: l.round, who: 'You', text: voice(s, l, 'speak', 'You', you.name), candidateId: you.id, delta: p.lift })
  endRound(s, l)
}

export function listGift(s: GameState): void {
  const p = giftPreview(s)
  if (!p.available) throw new Error(p.note)
  const l = atStage(s, 'player')
  const you = yours(l)
  l.gifted = true
  l.changes.push(...applyEffects(s, [{ t: 'coin', by: -GIFT_COST }], {}))
  l.account.push(`In round ${l.round} you gave ${GIFT_COST} coin in ${you.name}’s name.`)
  applyMove(l, { round: l.round, who: 'You', text: voice(s, l, 'gift', 'You', you.name), candidateId: you.id, delta: p.lift })
  endRound(s, l)
}

export function listHold(s: GameState): void {
  const p = holdPreview(s)
  if (!p.available) throw new Error(p.note)
  endRound(s, atStage(s, 'player'))
}

function endRound(s: GameState, l: ListState): void {
  if (l.round < l.rounds) {
    l.round++
    fillRoom(s, l)
    l.stage = l.pending.length ? 'room' : 'player'
    return
  }
  l.stage = 'claim'
  runClaim(s, l)
}

function runClaim(s: GameState, l: ListState): void {
  for (const c of l.candidates) {
    if (c.claimed) continue
    const left = remaining(l)
    if (left.length === 0) break
    if (c.isPlayer && left.length > 1) return
    c.claimed = left.reduce((best, b) => (POWER[b] > POWER[best] ? b : best))
  }
  settle(s, l)
}

export function listClaim(s: GameState, breed: Breed): void {
  const l = atStage(s, 'claim')
  if (!remaining(l).includes(breed)) throw new Error(`no ${breed} egg is left`)
  yours(l).claimed = breed
  runClaim(s, l)
}

function standingSummary(l: ListState): string[] {
  const you = yours(l)
  const totals = new Map<string, number>()
  for (const m of l.moves) {
    if (m.candidateId === you.id && m.who !== 'You') totals.set(m.who, (totals.get(m.who) ?? 0) + m.delta)
  }
  const list = (xs: [string, number][]) => xs.map(([who, n]) => `${who} (${signed(n)})`).join(', ')
  const lines: string[] = []
  const forYou = [...totals].filter(([, n]) => n > 0)
  const against = [...totals].filter(([, n]) => n < 0)
  if (forYou.length) lines.push(`Speaking for ${you.name}: ${list(forYou)}.`)
  if (against.length) lines.push(`Against: ${list(against)}.`)
  if (!forYou.length && !against.length) lines.push(`No one spoke for ${you.name} or against.`)
  return lines
}

function settle(s: GameState, l: ListState): void {
  const you = yours(l)
  for (const c of l.candidates) {
    const e = s.field.find((x) => x.id === c.id)
    if (e && c.claimed) e.won = true
  }
  l.won = you.claimed
  l.account.push(...standingSummary(l))
  l.account.push(`${you.name} finished ${ordinal(positionOf(l))} of ${cardinal(l.candidates.length)}.`)
  const above = l.candidates.slice(0, positionOf(l) - 1).filter((c) => c.claimed)
  if (above.length) {
    l.account.push(`The eggs went down the list: ${above.map((c) => `${c.name} took the ${BREED_NAMES[c.claimed!]}`).join(', ')}.`)
  }
  if (l.won) {
    hatch(s, l)
    l.stage = 'hatch'
  } else {
    l.account.push(`The eggs were gone before ${you.name}’s turn came. The board will remember the name next time.`)
    l.changes.push(...applyEffects(s, [{ t: 'listEdge', by: 1 }], {}))
    l.stage = 'done'
  }
  l.changes.push(...sitOutList(s))
  scheduleNextList(s)
  l.changes.push({
    label: 'The next list',
    detail: s.nextList.onTurn === NO_MORE_LISTS ? 'none: the wing is full' : `turn ${s.nextList.onTurn}`,
    tone: 'neutral',
  })
  s.candidateId = null
}

function hatch(s: GameState, l: ListState): void {
  const o = officer(s, yours(l).id)
  const breed = l.won!
  const taken = new Set(s.dragons.map((d) => d.name))
  const free = DRAGON_NAMES.filter((n) => !taken.has(n))
  const name = free.length ? pick(s, free) : `${pick(s, DRAGON_NAMES)} the Younger`
  const temper = pick(s, TEMPERS)
  s.dragons.push({ id: `dragon-${l.number}`, name, breed, captainId: o.id, temper, awayUntil: null, mendingUntil: null })
  o.rank = 'captain'
  o.deeds.push(`Took ${name} from the shell`)
  s.listEdge = 0
  l.changes.push(
    { label: name, detail: `${BREED_NAMES[breed]} hatchling, ${temper}`, tone: 'good' },
    { label: o.name, detail: `captain of ${name}`, tone: 'good' },
  )
  l.account.push(
    `The ${BREED_NAMES[breed]} hatched ${temper} and took ${o.name} for captain at once; the Corps will know it as ${name}.`,
  )
  const names = new Set(s.officers.map((x) => x.name))
  const pool = JUNIOR_POOL.filter((j) => !names.has(j.name))
  const count = Math.min(pool.length, int(s, JUNIORS[0], JUNIORS[1]))
  for (let i = 1; i <= count; i++) {
    const j = take(s, pool)
    const junior = {
      id: `junior-${l.number}-${i}`,
      name: j.name,
      rank: 'ensign' as const,
      gender: j.gender,
      skill: int(s, JUNIOR_SKILL[0], JUNIOR_SKILL[1]),
      record: 0,
      loyalty: 0,
      kinOf: null,
    }
    l.changes.push(...applyEffects(s, [{ t: 'join', officer: junior }], {}))
  }
  if (count) l.account.push(`${count === 1 ? 'A junior officer joins' : 'Two junior officers join'} the wing to crew ${name}.`)
}

function leave(s: GameState, l: ListState): void {
  const you = yours(l)
  s.result = {
    title: l.won ? `A ${BREED_NAMES[l.won]} for the Wing` : 'Passed Over',
    text: l.account.join(' '),
    changes: l.changes,
  }
  s.chronicle.push(
    `Turn ${s.turn}: list ${l.number}, ${you.name} ${
      l.won ? `won a ${BREED_NAMES[l.won]}` : `finished ${ordinal(positionOf(l))} and won nothing`
    }.`,
  )
  s.flags[stoodKey(l.number, you.id)] = 1
  s.flags[LAST_LIST] = l.number
  s.flags[LAST_LIST_WON] = l.won ? 1 : 0
  s.list = null
  s.phase = 'result'
}

export function listAdvance(s: GameState): void {
  const l = running(s)
  if (l.stage === 'room') {
    const m = l.pending.shift()
    if (m) applyMove(l, m)
    else l.stage = 'player'
  } else if (l.stage === 'hatch') {
    l.stage = 'done'
  } else if (l.stage === 'done') {
    leave(s, l)
  } else {
    throw new Error(`the list is waiting on you at ${l.stage}`)
  }
}

export function listStanding(s: GameState): {
  position: number
  eggsLeft: Breed[]
  inReach: boolean
  rowsInReach: number
} {
  const l = running(s)
  const position = positionOf(l)
  const eggsLeft = remaining(l)
  const above = l.candidates.slice(0, position - 1).filter((c) => c.claimed).length
  return {
    position,
    eggsLeft,
    inReach: yours(l).claimed !== null || position <= eggsLeft.length + above,
    rowsInReach: Math.min(l.eggs.length, l.candidates.length),
  }
}
