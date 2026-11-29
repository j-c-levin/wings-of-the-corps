export const PUSH_PLAIN = [
  '{who} wonders aloud whether {cand} is quite steady enough for an egg.',
  '{who} recalls, at length, a regrettable incident involving {cand} and a goat.',
  '{who} coughs whenever {cand}’s name is read, and is understood perfectly.',
  '{who} asks, very innocently, whether {cand} was not the officer who lost the Plymouth despatches.',
  '{who} observes that {cand}’s commander is better known in the newspapers than in the log-books.',
  '{who} hopes the board will not reward a covert that cannot keep its own promises.',
  '{who} says nothing against {cand} at all, very loudly, for a full minute.',
]

export const PUSH_KIN = [
  '{who} observes that {cand} has relations, which is not at all the same thing as merit.',
  '{who} wonders whether {cand} would be on the list at all without a family to put {cand} there.',
]

export const GRIEVANCE: Record<string, string[]> = {
  'Refused: ': [
    '{who} tells the board how {cand}’s commander would not fly {what} when asked.',
    '{who} has not forgotten that {what} was refused, and the board hears all about it.',
  ],
  'Let down: ': [
    '{who} recalls {what}, and how badly {cand}’s commander managed it.',
    '{who} reminds the board who was trusted with {what}, and what came of it.',
  ],
  'Slighted: ': [
    '{who} has not forgotten {what}, and makes sure the board does not either.',
    '{who} mentions {what}, coldly, and lets the board draw its own conclusions about {cand}.',
  ],
}

export const MORE_CANDIDATE_NAMES = [
  'Lt. Henry Ashdown', 'Lt. Charlotte Vane', 'Lt. Walter Pryor', 'Lt. Agnes Tolley',
  'Lt. Laurence Bligh', 'Lt. Margaret Coyle', 'Lt. Edward Stourton', 'Lt. Jane Ferrier',
  'Lt. Matthew Corbyn', 'Lt. Sophia Lidgate', 'Lt. Arthur Penhale', 'Lt. Clara Wenlock',
]
