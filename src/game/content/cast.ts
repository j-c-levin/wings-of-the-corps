import type { Breed, Figure, Officer } from '../types'

export const PATRON_A_ID = 'barham'
export const PATRON_B_ID = 'ashcombe'

const figureOf = (
  id: string,
  name: string,
  title: string,
  role: Figure['role'],
  gender: Figure['gender'],
  tier: Figure['tier'],
  blurb: string,
): Figure => ({ id, name, title, role, gender, tier, strained: false, blurb, memory: [] })

export const FIGURES: Figure[] = [
  figureOf(
    PATRON_A_ID,
    'Lord Barham',
    'Viscount and friend of the Corps',
    'patron',
    'm',
    1,
    'Speaks for the Corps in the Lords and expects the Corps to remember it. Likes results, his nephew, and being paid in kind; cannot abide Lady Ashcombe or the Admiralty’s excuses.',
  ),
  figureOf(
    PATRON_B_ID,
    'Lady Ashcombe',
    'Dowager Countess',
    'patron',
    'f',
    0,
    'Keeps the best table in Mayfair and forgets neither a kindness nor a slight. Dotes on her niece and on Captain Fane’s manners; does not receive Lord Barham, or anybody in trade.',
  ),
  figureOf(
    'harcourt',
    'Sir Josiah Harcourt',
    'Baronet and shipowner',
    'patron',
    'm',
    0,
    'Made his fortune in sugar and wishes to be admired for something that does not smell of it. Open-handed with money and errands; longs to be received in Berkeley Square, and is thought a profiteer at the Admiralty.',
  ),
  figureOf(
    'wexford',
    'Mrs Wexford',
    'Banker’s widow',
    'patron',
    'f',
    0,
    'Lends money to half the peerage and knows what the other half owes. Likes plain dealing, early news and debts paid on the day; holds a drawer full of Captain Fane’s notes of hand.',
  ),
  figureOf(
    'fane',
    'Captain Fane',
    'Commander of the Kent Wing',
    'rival',
    'm',
    -1,
    'Gerard Fane is handsome, decorated, in debt, and certain that every egg in England was meant for his own officers. Flies for the gallery and never forgives being laughed at.',
  ),
  figureOf(
    'pike',
    'Captain Pike',
    'Commander of the Northern Wing',
    'rival',
    'm',
    0,
    'Lucan Pike says little and means all of it. He respects a straight answer and a clean log, thinks Fane a peacock, and has no use for anyone who keeps a ledger of favours.',
  ),
  figureOf(
    'wetherby',
    'Sir Anthony Wetherby',
    'Secretary to the Admiralty',
    'admiralty',
    'm',
    0,
    'Loves a return made in triplicate and is wounded by irregularity as other men are by insult. Detests officers in newspapers and dragons on private errands, his own excepted.',
  ),
  figureOf(
    'cray',
    'Admiral Cray',
    'Lord Commissioner of the Admiralty',
    'admiralty',
    'm',
    0,
    'Sir Hugh Cray is a sea-officer who distrusts dragons on principle and relies on them in practice. Warms to hard service plainly done; despises patrons, their errands, and Lord Barham’s speeches.',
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
  officerOf('edmund', 'Edmund Barham', 'lieutenant', 'm', 3, 0, PATRON_A_ID),
  officerOf('harriet', 'Harriet Ashcombe', 'lieutenant', 'f', 3, 0, PATRON_B_ID),
  officerOf('pell', 'Jem Pell', 'ensign', 'm', 2, 1, null),
  officerOf('marsh', 'Kitty Marsh', 'midwingman', 'f', 2, 1, null),
]

export const DRAGON_NAMES = [
  'Alacritas', 'Pertinax', 'Favonius', 'Constantia', 'Hilaritas', 'Intrepidus', 'Sagitta', 'Tempestas',
  'Aquilo', 'Corvinus', 'Felicitas', 'Meridiana', 'Fulgor', 'Procella', 'Vigilantia', 'Audentia',
]

export const TEMPERS = [
  'proud', 'sly', 'greedy', 'bookish', 'argumentative', 'cheerful', 'territorial', 'vain',
  'inquisitive', 'fastidious', 'sentimental', 'literal-minded',
]

export const RIVAL_CANDIDATE_NAMES = [
  'Lt. Augustus Fitch', 'Lt. Rupert Calloway', 'Lt. Mary Dunstan', 'Lt. Basil Hartley',
  'Lt. Cecil Wrenn', 'Lt. Dorothea Quill', 'Lt. Frederick Lowe', 'Lt. Isabel Marchmont',
]

export const OUTSIDER_BACKERS = [
  'Lord Ormsby', 'Commodore Strachey', 'The Bishop of Ely', 'Sir Walter Pryce',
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
