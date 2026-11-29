import { POWER, POWER_SHORT_STEP, POWER_STEP } from './balance'
import { BREED_NAMES } from './content/cast'
import { ALL_ORDERS } from './content/orders'
import type { Breed } from './types'

const ROLES: Record<Breed, { role: string; line: string }> = {
  winchester: { role: 'courier', line: 'Small and quick: despatches, passengers and errands, and little else.' },
  greyling: { role: 'flank skirmisher', line: 'A light fighter, a little stronger than a courier on any order.' },
  greyCopper: { role: 'middleweight fighter', line: 'Strong enough to fight alone, and to escort.' },
  yellowReaper: { role: 'backbone', line: 'The heaviest the Corps will give you here: a formation is built around one.' },
}

const pct = (x: number) => `${Math.round(x * 100)}%`

export function breedView(breed: Breed): { name: string; role: string; power: number; note: string } {
  const power = POWER[breed]
  const solo = ALL_ORDERS.filter((o) => o.dragons === 1)
  const able = solo.filter((o) => o.minPower <= power).length
  const heavier = [...new Set(solo.filter((o) => o.minPower > power).map((o) => o.minPower))].sort((a, b) => a - b)
  const parts = [
    ROLES[breed].line,
    `Power ${power}: alone it can fly ${able} of the ${solo.length} single-dragon orders`,
  ]
  if (heavier.length) parts.push(`orders that need power ${heavier.join(' or ')} want a heavier dragon or more`)
  parts.push(`pair orders need a second dragon beside it`)
  const note = `${parts[0]} ${parts.slice(1).join('; ')}. Each point of power above what an order needs adds ${pct(POWER_STEP)} to the odds; each point short costs ${pct(POWER_SHORT_STEP)}.`
  return { name: BREED_NAMES[breed], role: ROLES[breed].role, power, note }
}
