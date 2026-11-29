import type { Breed } from './types'

export const VERSION = 2
export const RENOWN_GOAL = 50
export const EXPECT_CREEP = 0.55
export const EXPECT_CREEP_FROM = 16
export const CREEP_STEP = 25
export const EXPECT_SHARE = 0.1
export const UNDER_LIMIT = 5
export const RELIEF_FROM = 15
export const STANDING_MARGIN = 5
export const MAX_DRAGONS = 3
export const POWER = { winchester: 1, greyling: 1, greyCopper: 2, yellowReaper: 3 }
export const BASE_SUCCESS = [0.92, 0.8, 0.45, 0.25]
export const POWER_STEP = 0.1, SKILL_STEP = 0.03, SKILL_BASE = 3
export const ODDS_FLOOR = 0.05, ODDS_CEIL = 0.98
export const ORDER_RENOWN = [2, 8, 8, 11], FAIL_RENOWN = [1, 3, 18, 28], DECLINE_RENOWN = [1, 1, 1, 2]
export const FAIL_SHARE = 0.2
export const ORDER_COIN = [5, 10, 20, 35]
export const RECORD_CAPTAIN = 1, RECORD_RIDER = 2
export const OFFICER_DEATH = 0.5, DRAGON_LOSS = 0.5
export const WOUND_TURNS = [2, 5]
export const LIST_TURNS = [2, 13, 24, 35], LIST_EVERY = 11, LIST_REOPEN = 6
export const LIST_ROUNDS = 3
export const CALL_LIFT = { 1: 2, 2: 4, 3: 6 }
export const HOSTILE_PUSH = { '-1': 1, '-2': 2, '-3': 3 }
export const SPEAK_COST = 4, SPEAK_LIFT = 2, GIFT_COST = 15, GIFT_LIFT = 1
export const KIN_BONUS = 1
export const CALLS_PER_LIST = 2
export const NO_MORE_LISTS = 9999
export const JUNIORS = [1, 2], JUNIOR_SKILL = [2, 4]
export const ORDER_SHARE = 0.5
export const SQUEEZE_SHARE = 0.2
export const EVENT_GAP = 8
export const QUIET_COST = 10

const ALL_BREEDS: Breed[] = ['winchester', 'greyling', 'greyCopper', 'yellowReaper']

export const EGGS_BY_LIST: Record<number, { count: number; fixed: Breed[]; pool: Breed[] }> = {
  2: { count: 2, fixed: [], pool: ['winchester', 'greyling', 'greyCopper'] },
  3: { count: 3, fixed: ['greyCopper'], pool: ALL_BREEDS },
  4: { count: 3, fixed: ['yellowReaper'], pool: ALL_BREEDS },
}

export const FIELD_BY_LIST: Record<number, { size: number; open: [number, number]; lift: [number, number] }> = {
  2: { size: 5, open: [1, 5], lift: [0, 2] },
  3: { size: 6, open: [3, 8], lift: [0, 2] },
  4: { size: 6, open: [4, 10], lift: [0, 3] },
}

export const SCRIPTED_FIELD: { score: number; lifts: number[] }[] = [
  { score: 8, lifts: [1, 1, 1] },
  { score: 7, lifts: [1, 0, 1] },
  { score: 2, lifts: [0, -3, 0] },
  { score: 1, lifts: [0, 0, -2] },
  { score: 0, lifts: [1, -2, 0] },
]
