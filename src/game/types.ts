export type Tier = -3 | -2 | -1 | 0 | 1 | 2 | 3
export type Breed = 'winchester' | 'greyling' | 'greyCopper' | 'yellowReaper'
export type Rank = 'ensign' | 'midwingman' | 'lieutenant' | 'captain'
export type Phase = 'event' | 'result' | 'list' | 'ended'
export type Ending = 'promoted' | 'relieved' | 'wing-lost'

export interface Figure {
  id: string
  name: string
  title: string
  role: 'patron' | 'rival' | 'admiralty'
  gender: 'm' | 'f'
  tier: Tier
  strained: boolean
  blurb: string
  memory: string[]
}

export interface Officer {
  id: string
  name: string
  rank: Rank
  gender: 'm' | 'f'
  skill: number
  record: number
  deeds: string[]
  loyalty: number
  kinOf: string | null
  status: 'serving' | 'dead' | 'gone'
  heldForDragonId: string | null
}

export interface Dragon {
  id: string
  name: string
  breed: Breed
  captainId: string
  temper: string
  awayUntil: number | null
  mendingUntil: number | null
  since?: number
}

export type Slots = Record<string, string>

export type Effect =
  | { t: 'tier'; figure: string; by: number; hidden?: boolean; memo?: string }
  | { t: 'serve'; figure: string }
  | { t: 'renown'; by: number }
  | { t: 'coin'; by: number }
  | { t: 'record'; officer: string; by: number; deed?: string }
  | { t: 'loyalty'; officer: string; by: number }
  | { t: 'join'; officer: Omit<Officer, 'status' | 'heldForDragonId' | 'deeds'> }
  | { t: 'leave'; officer: string }
  | { t: 'hold'; officer: string; dragon: string }
  | { t: 'release'; officer: string }
  | { t: 'mend'; dragon: string; turns: number }
  | { t: 'away'; dragon: string; turns: number }
  | { t: 'queue'; event: string; inTurns: number }
  | { t: 'flag'; key: string; value: number }
  | { t: 'listEdge'; by: number }

export interface Change {
  label: string
  detail: string
  tone: 'good' | 'bad' | 'neutral'
}

export interface Needs {
  coin?: number
  renown?: number
  freeDragon?: boolean
  tierAtLeast?: { figure: string; tier: Tier }
}

export interface OptionTemplate {
  id: string
  label: string
  needs?: Needs
  effects: Effect[] | ((s: GameState, slots: Slots) => Effect[])
  result: string
}

export interface EventTemplate {
  id: string
  category: 'opening' | 'society' | 'favour' | 'covert' | 'consequence'
  title: string
  body: string
  once?: boolean
  weight?: number
  when?: (s: GameState) => boolean
  cast?: (s: GameState, pick: <T>(xs: T[]) => T) => Slots | null
  options: OptionTemplate[]
}

export interface OrderTemplate {
  id: string
  title: string
  body: string
  asker: 'admiralty' | 'patron'
  difficulty: 1 | 2 | 3 | 4
  stakes: 'wounds' | 'officer' | 'dragon'
  dragons: 1 | 2
  minPower: number
  awayTurns: number
  notable: boolean
  success: string
  failure: string
  when?: (s: GameState) => boolean
}

export interface Odds {
  success: number
  word: 'slight' | 'fair' | 'grave' | 'desperate'
  atStake: string
}

export interface ActiveOrder {
  templateId: string
  askerId: string | null
  dragonIds: string[]
  riderId: string | null
  returnsOn: number
  success?: number
  failRenown?: number
  pay?: Pay
}

export interface Pay {
  renown: number
  coin: number
  regard: boolean
}

export interface FieldEntry {
  id: string
  name: string
  backer: string
  won: boolean
}

export type Current =
  | { kind: 'event'; templateId: string; slots: Slots }
  | { kind: 'order'; templateId: string; askerId: string | null }
  | { kind: 'putForward' }

export interface Report {
  title: string
  text: string
  changes: Change[]
}

export interface Candidate {
  id: string
  name: string
  backer: string
  score: number
  isPlayer: boolean
  lifts: number[]
  claimed: Breed | null
}

export interface ListMove {
  round: number
  who: string
  text: string
  candidateId: string
  delta: number
}

export interface ListState {
  number: number
  scripted: boolean
  eggs: Breed[]
  candidates: Candidate[]
  round: number
  rounds: number
  stage: 'room' | 'player' | 'claim' | 'hatch' | 'done'
  moves: ListMove[]
  pending: ListMove[]
  callsMade: Record<string, number>
  spoke: boolean
  gifted: boolean
  won: Breed | null
  account: string[]
  changes: Change[]
}

export interface GameState {
  version: number
  seed: number
  rng: number
  turn: number
  phase: Phase
  ending: Ending | null
  renown: number
  expectation: number
  underFor: number
  coin: number
  figures: Figure[]
  officers: Officer[]
  dragons: Dragon[]
  active: ActiveOrder[]
  current: Current | null
  result: Report | null
  reports: Report[]
  queue: { event: string; onTurn: number; slots: Slots }[]
  seen: Record<string, number>
  flags: Record<string, number>
  list: ListState | null
  nextList: { onTurn: number; number: number; eggs: Breed[] }
  listEdge: number
  candidateId: string | null
  field: FieldEntry[]
  lostDragons: string[]
  chronicle: string[]
  epilogue: string[]
}
