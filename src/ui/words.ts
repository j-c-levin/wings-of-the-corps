import { BREED_NAMES } from '../game'
import type { Breed, Change, Dragon, Figure, GameState, Officer, Rank, StandingWord, Tier } from '../game'

export const TIERS: Tier[] = [3, 2, 1, 0, -1, -2, -3]

export const TIER_WORDS: Record<Tier, { short: string; long: string }> = {
  3: { short: 'Ride or die', long: 'Ride or die. There for you no matter what.' },
  2: {
    short: 'Helps in material ways',
    long: 'Helps in material ways. Can be called on regularly; deeply in your debt.',
  },
  1: {
    short: 'Will speak up for you',
    long: 'Will speak up for you: a little support. Lean too often and they slip to 0.',
  },
  0: { short: 'Owes you nothing', long: 'Owes you nothing and gives you nothing.' },
  [-1]: { short: 'Hostile', long: 'Hostile.' },
  [-2]: {
    short: 'Wants you disappointed',
    long: 'Goes out of their way to see you disappointed.',
  },
  [-3]: { short: 'Will spite you', long: 'Will spite you even when it does them no good.' },
}

export const STRAINED = 'Leaned on already. Ask again before doing them a service and they slip to 0.'

export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

export const RANKS: Record<Rank, string> = {
  ensign: 'Ensign',
  midwingman: 'Midwingman',
  lieutenant: 'Lieutenant',
  captain: 'Captain',
}

export const ROLES: Record<Figure['role'], string> = {
  patron: 'Patrons',
  admiralty: 'The Admiralty',
  rival: 'Rival commanders',
}

export function statusText(st: { state: 'home' | 'away' | 'mending'; until: number | null }): string {
  if (st.state === 'away') return `away until turn ${st.until}`
  if (st.state === 'mending') return `mending until turn ${st.until}`
  return 'at home'
}

export const STANDING_LINES: Record<StandingWord, string> = {
  unremarked: 'Too new in command for much to be expected of you yet.',
  secure: 'Well clear of what is expected of you.',
  comfortable: 'Clear of what is expected of you, with something to spare.',
  watched: 'Only just above what is expected of you.',
  'in danger': 'Below what is expected of you. Climb back over the line or be relieved.',
  'patience nearly spent': 'Far below what is expected, or below it too long. You are about to be relieved.',
}

export const minus = (text: string | number): string => String(text).replace(/(^|[\s(])-(?=\d)/g, '$1−')

export interface Stakes {
  plain: Change[]
  bodies: { label: string; detail: string; chance: string | null }[]
  captain: string | null
  kin: { figure: string; cost: string; officer: string }[]
}

export function stakes(failCost: Change[]): Stakes {
  const out: Stakes = { plain: [], bodies: [], captain: null, kin: [] }
  for (const c of failCost) {
    const detail = c.detail.replace(/,? if it fails$/, '')
    const chance = /^(.*) \((1 in \d+)\)$/.exec(detail)
    const kin = /^(-\d+) if (.+) falls$/.exec(detail)
    if (c.label === 'If a captain falls') out.captain = detail
    else if (kin) out.kin.push({ figure: c.label, cost: kin[1], officer: kin[2] })
    else if (chance) out.bodies.push({ label: c.label, detail: chance[1], chance: chance[2] })
    else if (detail.startsWith('grounded ')) out.bodies.push({ label: c.label, detail, chance: null })
    else out.plain.push({ ...c, detail })
  }
  if (!out.bodies.some((b) => b.chance)) {
    out.plain.push(...out.bodies.map((b) => ({ label: b.label, detail: b.detail, tone: 'bad' as const })))
    out.bodies = []
  }
  return out
}

export interface Fallen {
  name: string
  kind: 'officer' | 'dragon'
  breed: Breed | null
  line: string
}

export function fallen(s: GameState, changes: Change[]): { lost: Fallen[]; rest: Change[] } {
  const lost: Fallen[] = []
  const rest: Change[] = []
  for (const c of changes) {
    const o = c.detail === 'killed' ? s.officers.find((x) => x.name === c.label && x.status === 'dead') : undefined
    const d = c.detail === 'lost' ? s.lostDragons.find((x) => x.startsWith(`${c.label} the `)) : undefined
    if (o) {
      const kin = s.figures.find((f) => f.id === o.kinOf)
      const rank = `${RANKS[o.rank]}${kin ? `, kin to ${kin.name}` : ''}.`
      lost.push({
        name: o.name,
        kind: 'officer',
        breed: null,
        line: o.deeds.length ? `${rank} On the record: ${o.deeds.join('; ')}.` : rank,
      })
    } else if (d) {
      const breed = (Object.keys(BREED_NAMES) as Breed[]).find((b) => d.endsWith(` the ${BREED_NAMES[b]}`)) ?? null
      lost.push({ name: c.label, kind: 'dragon', breed, line: breed ? `${BREED_NAMES[breed]}.` : '' })
    } else rest.push(c)
  }
  return { lost, rest }
}

export const captainOf =(d: Dragon, officers: Officer[]): Officer | undefined =>
  officers.find((o) => o.id === d.captainId)

export const paragraphs = (text: string): string[] => text.split(/\n\s*\n/).filter(Boolean)

export const still = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const ms = (n: number): number => (still() ? 0 : n)

export const DRAGON_PATH =
  'M32 0l2 4.500-1 4 .600 4.500C42 5 54 4 62 10c-5 2-8 6-9 12-3-3-6-3-9 3-2-4-6-4-8.500 0l-2.100 6c0 5-.400 9-.700 11.500L35 44l-3 4-3-4 2.300-1.500c-.300-2.500-.700-6.500-.700-11.500l-2.100-6c-2.500-4-6.500-4-8.500 0-3-6-6-6-9-3-1-6-4-10-9-12 8-6 20-5 28.400 3l.600-4.500-1-4Z'
