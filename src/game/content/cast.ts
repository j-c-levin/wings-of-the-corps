import type { Breed, Figure, Officer } from '../types'

export const PATRON_A_ID = 'barham'
export const PATRON_B_ID = 'ashcombe'

const figureOf = (
  id: string,
  name: string,
  title: string,
  role: Figure['role'],
  tier: Figure['tier'],
  blurb: string,
): Figure => ({ id, name, title, role, tier, strained: false, blurb, memory: [] })

export const FIGURES: Figure[] = [
  figureOf(
    PATRON_A_ID,
    'Lord Barham',
    'Viscount and friend of the Corps',
    'patron',
    1,
    'Has the ear of three ministers and the patience of none of them, which makes his approval worth having.',
  ),
  figureOf(
    PATRON_B_ID,
    'Lady Ashcombe',
    'Dowager Countess',
    'patron',
    0,
    'Keeps the best table in Mayfair and remembers every guest who failed to write the next morning.',
  ),
  figureOf(
    'harcourt',
    'Sir Edmund Harcourt',
    'Baronet and shipowner',
    'patron',
    0,
    'Made his fortune in sugar and now wishes to be admired for something that does not smell of it.',
  ),
  figureOf(
    'wexford',
    'Mrs Wexford',
    'Banker’s widow',
    'patron',
    0,
    'Lends money to half the peerage and opinions to the other half, always at a fair rate of interest.',
  ),
  figureOf(
    'fane',
    'Captain Gerard Fane',
    'Commander of the Kent Wing',
    'rival',
    -1,
    'Handsome, decorated, and quite certain that every egg in England was meant for his own officers.',
  ),
  figureOf(
    'pike',
    'Captain Lucan Pike',
    'Commander of the Northern Wing',
    'rival',
    0,
    'Speaks seldom, bets rarely, and has never once been seen to lose at either.',
  ),
  figureOf(
    'wetherby',
    'Sir Anthony Wetherby',
    'Secretary to the Admiralty',
    'admiralty',
    0,
    'Signs a great many orders a day and has read, by his own account, nearly all of them.',
  ),
  figureOf(
    'cray',
    'Admiral Sir Hugh Cray',
    'Lord Commissioner of the Admiralty',
    'admiralty',
    0,
    'Distrusts dragons on principle and has been obliged by the war to rely upon them in practice.',
  ),
]

const officerOf = (
  id: string,
  name: string,
  rank: Officer['rank'],
  gender: Officer['gender'],
  skill: number,
  loyalty: number,
  kinOf: string | null,
): Officer => ({
  id,
  name,
  rank,
  gender,
  skill,
  record: 0,
  deeds: [],
  loyalty,
  kinOf,
  status: 'serving',
  heldForDragonId: null,
})

export const STARTING_OFFICERS: Officer[] = [
  officerOf('reeve', 'Tom Reeve', 'lieutenant', 'm', 5, 0, null),
  officerOf('edmund', 'Hon. Edmund Barham', 'lieutenant', 'm', 3, 0, PATRON_A_ID),
  officerOf('harriet', 'Miss Harriet Ashcombe', 'lieutenant', 'f', 3, 0, PATRON_B_ID),
  officerOf('pell', 'Jem Pell', 'ensign', 'm', 2, 1, null),
  officerOf('marsh', 'Kitty Marsh', 'midwingman', 'f', 2, 1, null),
]

export const DRAGON_NAMES = [
  'Argent', 'Bellwether', 'Caliban', 'Dunmore', 'Estuary', 'Fenwick', 'Gallant', 'Hartshorn',
  'Ironsides', 'Jubilee', 'Kestrel', 'Lantern', 'Mercator', 'Nightjar', 'Orrery', 'Pemberton',
]

export const TEMPERS = [
  'proud', 'sly', 'greedy', 'bookish', 'sullen', 'cheerful', 'territorial', 'vain',
]

export const RIVAL_CANDIDATE_NAMES = [
  'Lt. Augustus Fitch', 'Lt. Rupert Calloway', 'Lt. Mary Dunstan', 'Lt. Basil Hartley',
  'Lt. Cecil Wrenn', 'Lt. Dorothea Quill', 'Lt. Frederick Lowe', 'Lt. Isabel Marchmont',
]

export const OUTSIDER_BACKERS = [
  'Lord Ormsby', 'Commodore Lenton', 'The Bishop of Ely', 'Sir Walter Pryce',
  'The Duchess of Arlesford', 'General Tolland', 'Mr Alderman Coote', 'Lady Penrose',
]

export const BREED_NAMES: Record<Breed, string> = {
  winchester: 'Winchester',
  greyling: 'Greyling',
  greyCopper: 'Grey Copper',
  yellowReaper: 'Yellow Reaper',
}

export const JUNIOR_POOL: { name: string; gender: 'm' | 'f' }[] = [
  { name: 'Ned Furlong', gender: 'm' },
  { name: 'Peggy Ainslie', gender: 'f' },
  { name: 'Hal Mortimer', gender: 'm' },
  { name: 'Susan Treadwell', gender: 'f' },
  { name: 'Davy Kettering', gender: 'm' },
  { name: 'Lucy Brand', gender: 'f' },
  { name: 'Owen Pritchard', gender: 'm' },
  { name: 'Bess Hollins', gender: 'f' },
  { name: 'Kit Somers', gender: 'm' },
  { name: 'Nan Fairley', gender: 'f' },
]
