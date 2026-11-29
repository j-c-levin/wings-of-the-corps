import type { EventTemplate } from '../../types'
import { PATRON_A_ID, PATRON_B_ID } from '../cast'

export const OPENING_ID = 'sponsorship'

export const SPONSORSHIP: Record<string, { strains: string | null }> = {
  edmund: { strains: null },
  harriet: { strains: null },
  reeve: { strains: PATRON_A_ID },
}

export const sponsorship: EventTemplate = {
  id: OPENING_ID,
  category: 'opening',
  title: 'A Name for the List',
  body:
    'Three eggs are to be allotted at Loch Laggan tomorrow, and your covert, which consists of one berth, one clearing and no dragon, may put forward a single name. Three lieutenants have been waiting on your step since breakfast. One of them is plainly the best aviator of the three; the other two have relations.',
  once: true,
  cast: () => ({ a: PATRON_A_ID, b: PATRON_B_ID, edmund: 'edmund', harriet: 'harriet', reeve: 'reeve' }),
  options: [
    {
      id: 'edmund',
      label: 'Put forward {edmund}, nephew to {a}',
      effects: [],
      result:
        '{a} is pleased, in the manner of a man who expected nothing less, and promises to say a word at the list. {edmund} thanks you twice and goes to polish his boots.',
    },
    {
      id: 'harriet',
      label: 'Put forward {harriet}, niece to {b}',
      effects: [
        { t: 'tier', figure: 'b', by: 1 },
        { t: 'tier', figure: 'a', by: -1, memo: 'you put forward {harriet} over his nephew' },
      ],
      result:
        '{b} sends a note in her own hand, which those who know her say is unheard of. {a} hears of it at his club and is noticeably cooler at dinner.',
    },
    {
      id: 'reeve',
      label: 'Put forward {reeve}, who is simply the best',
      effects: [{ t: 'tier', figure: 'b', by: -1, memo: 'you put forward {reeve} over her niece' }],
      result:
        '{reeve} goes red to the ears. {b} takes the slight to her niece exactly as personally as was feared, and {a} will still speak for you, but lets it be known that he does so as a kindness he does not mean to repeat.',
    },
  ],
}
