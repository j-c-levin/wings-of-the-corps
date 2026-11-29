export type Voice = 'rise' | 'fall' | 'push' | 'unasked' | 'call' | 'speak' | 'gift'

export const VOICES: Record<Voice, string[]> = {
  rise: [
    '{who} reminds the board that {cand} was passed over last spring, and by whom.',
    '{who} lets fall that {cand} dined with the Duke of York on Tuesday.',
    '{who} reads aloud a letter in praise of {cand}, signed by nobody in particular.',
    '{who} observes that {cand} has never once been seen to drop a despatch.',
    '{who} promises the board a very good claret, should {cand} be remembered.',
    '{who} mentions, quite by chance, that {cand}’s mother is a cousin of the chairman.',
  ],
  fall: [
    '{who} rises to speak for {cand} and is found to have confused the name with a worse officer.',
    '{who} is called to the door by a creditor mid-sentence, and {cand} is quietly forgotten.',
    '{who} is heard to have backed the peace with Bonaparte, and {cand}’s stock falls with it.',
    '{who} speaks for {cand} so long and so warmly that the board begins to suspect a debt.',
  ],
  push: [
    '{who} wonders aloud whether {cand} is quite steady enough for an egg.',
    '{who} recalls, at length, a regrettable incident involving {cand} and a goat.',
    '{who} observes that {cand} has relations, which is not at all the same thing as merit.',
    '{who} coughs whenever {cand}’s name is read, and is understood perfectly.',
    '{who} asks, very innocently, whether {cand} was not the officer who lost the Plymouth despatches.',
  ],
  unasked: [
    '{who} speaks for {cand} before you can so much as catch an eye, and at some length.',
    '{who} needs no asking: {cand} is declared the finest officer of the season.',
    '{who} stands, looks hard at the chairman, and says that {cand} will do very well.',
  ],
  call: [
    '{who} rises at your request and speaks warmly of {cand}.',
    '{who}, at a nod from you, assures the board that {cand} is as good as any officer in England.',
    '{who} takes the chairman aside at your asking, and {cand}’s name is read again more kindly.',
    '{who} answers your note by return and lends {cand} the weight of an old family.',
  ],
  speak: [
    'You speak for {cand} yourself, and the board weighs your renown against your manners.',
    'You stand and give the board {cand}’s record, plainly, without once mentioning relations.',
  ],
  gift: [
    'You send a handsome sum to the Corps orphans’ fund, and {cand} is seen in a kinder light.',
    'You stand the board a dinner at the Bedford, and {cand} is toasted twice before the fish.',
  ],
}
