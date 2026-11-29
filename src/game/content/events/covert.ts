import type { Effect, EventTemplate, GameState, Officer, Slots } from '../../types'
import {
  atHome,
  coin,
  edge,
  earn,
  flag,
  freeHands,
  fx,
  hands,
  hold,
  juniors,
  leave,
  listIn,
  listWithin,
  loyalty,
  mend,
  people,
  promiseKey,
  record,
  release,
  renown,
  sound,
  staged,
  tier,
  tierOf,
  unpromised,
  type Chooser,
} from './helpers'

export const funeralKey = (officerId: string): string => `funeral:${officerId}`
const heldKey = (officerId: string): string => `held:${officerId}`
const heldSince = (s: GameState, slots: Slots): Effect[] => [flag(heldKey(slots.officer), s.nextList.number)]

const hopefuls = (s: GameState): Officer[] =>
  freeHands(s).filter((o) => o.kinOf === null && unpromised(s, o) && (o.rank === 'lieutenant' || o.record >= 2))

function twoOf<T>(pick: Chooser, xs: T[]): [T, T] | null {
  if (xs.length < 2) return null
  const a = pick(xs)
  return [a, pick(xs.filter((x) => x !== a))]
}

const plainQuestion: EventTemplate = {
  id: 'plain-question',
  category: 'covert',
  title: 'A Plain Question',
  body:
    '{officer} asks for five minutes of your time and uses two of them. There is a list coming. Every patrol has been flown as asked, and nothing asked in return until now. Is there to be an egg at the end of it, or would it be wiser to stop hoping?',
  ...staged(
    (s, pick) => (hopefuls(s).length ? { officer: pick(hopefuls(s)).id } : null),
    (s) => s.dragons.length > 0 && listIn(s) !== Infinity,
  ),
  options: [
    {
      id: 'promise',
      label: 'Promise the next list',
      effects: (s, slots) => [loyalty('officer', 1), flag(promiseKey(slots.officer), s.nextList.number)],
      result:
        'You give your word that {officer}’s name goes up next. It is received with a short nod and a very long breath. The whole covert knows by supper, which will make it a good deal harder to forget.',
    },
    {
      id: 'nothing',
      label: 'Promise nothing',
      effects: [loyalty('officer', -1)],
      result:
        'You say that a list is decided on the day and not before. {officer} thanks you for your candour, in the voice people keep for thanking surgeons.',
    },
  ],
}

const offerFromKent: EventTemplate = {
  id: 'offer-from-kent',
  once: true,
  category: 'covert',
  title: 'An Offer from Kent',
  body:
    '{fane} has offered {officer} a berth aboard his Reaper: a dozen crew, real fighting, and a commander whose candidates are known to the board. {officer} has had the decency to bring you the letter before answering it.',
  ...staged(
    (s, pick) => (hopefuls(s).length ? { ...people('fane'), officer: pick(hopefuls(s)).id } : null),
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'promise',
      label: 'Promise {officer} your next egg',
      effects: (s, slots) => [
        loyalty('officer', 1),
        tier('fane', -1),
        flag(promiseKey(slots.officer), s.nextList.number),
      ],
      result:
        'You say that the covert’s next name at the list is {officer}’s, and you say it before witnesses. The letter to Kent is a civil refusal. {fane} is not used to being refused by lieutenants and knows whom to blame for it.',
    },
    {
      id: 'blessing',
      label: 'Let {officer} go with your blessing',
      effects: [leave('officer'), earn('fane')],
      result:
        '{officer} goes to Kent with a letter of character and your good wishes. {fane} had expected a quarrel and finds himself obliged instead, which he carries off gracefully. The covert is one good officer the poorer.',
    },
    {
      id: 'forbid',
      label: 'Refuse to sign the transfer',
      effects: [loyalty('officer', -1)],
      result:
        'You remind {officer} that a transfer wants a commander’s signature, and that yours is not to be had. {officer} stays, as one stays in out of the rain. {fane} tells the story at dinner as an instance of your generosity.',
    },
  ],
}

const secondAttachment: EventTemplate = {
  id: 'second-attachment',
  category: 'covert',
  title: 'A Second Attachment',
  body:
    'The surgeon remarks that {dragon} has grown used to {officer}, to the point of saving out the best of the mutton. A dragon so attached might accept a second captain if the worst befell {captain}. It would mean keeping {officer} beside {dragon} always, and off every list.',
  ...staged((s, pick) => {
    const taken = new Set(hands(s).map((o) => o.heldForDragonId))
    const dragons = atHome(s).filter((d) => !taken.has(d.id))
    const officers = freeHands(s)
    if (!dragons.length || !officers.length) return null
    const dragon = pick(dragons)
    const seniors = officers.filter((o) => o.rank === 'lieutenant')
    return { dragon: dragon.id, captain: dragon.captainId, officer: pick(seniors.length ? seniors : officers).id }
  }),
  options: [
    {
      id: 'order',
      label: 'Order {officer} to stay by {dragon}',
      effects: fx(hold('officer', 'dragon'), loyalty('officer', -1), heldSince),
      result:
        'The order is read and obeyed. {dragon} is pleased to have the arrangement made regular. {officer} salutes, and can be seen that evening looking at the list of eggs pinned up in the mess, as at a ship that has sailed.',
    },
    {
      id: 'ask',
      label: 'Ask it as a favour, and pay for it',
      needs: { coin: 15 },
      effects: fx(hold('officer', 'dragon'), coin(-15), heldSince),
      result:
        'You put it as a service to the covert, and add a lieutenant’s share of the next prize in advance. {officer} takes a day to think and then agrees, like a person signing a long lease.',
    },
    {
      id: 'leave',
      label: 'Leave things as they are',
      effects: [],
      result:
        'You tell the surgeon that {captain} intends to live for ever. {dragon}, overhearing, says that this is very proper, and asks what the surgeon meant by the worst.',
    },
  ],
}

const bench: EventTemplate = {
  id: 'the-bench',
  category: 'covert',
  title: 'The Bench',
  weight: 2,
  body:
    '{officer} has been kept beside {dragon} against the day {captain} does not come home, and has now watched a list go by from the ground. Nothing has been said. The harness has never been so well oiled, and the Gazette’s promotions are read aloud at breakfast, every one.',
  ...staged((s, pick) => {
    const held = hands(s).filter(
      (o) => s.dragons.some((d) => d.id === o.heldForDragonId) && (s.flags[heldKey(o.id)] ?? 0) < s.nextList.number,
    )
    if (!held.length) return null
    const officer = pick(held)
    const dragon = s.dragons.find((d) => d.id === officer.heldForDragonId)!
    return { officer: officer.id, dragon: dragon.id, captain: dragon.captainId }
  }),
  options: [
    {
      id: 'release',
      label: 'Release {officer} to the lists',
      effects: [release('officer'), loyalty('officer', 1)],
      result:
        'You say that the covert will take its chance. {officer} thanks you in very few words and goes to brush a coat for the board. {dragon} asks whether this means that {officer} is going away, and is not wholly comforted by ‘not yet’.',
    },
    {
      id: 'rent',
      label: 'Hold firm, and pay for the waiting',
      needs: { coin: 10 },
      effects: [coin(-10)],
      result:
        'You cannot give {officer} an egg, so you give what you can: ten guineas and the first place at the mess table. It is taken civilly. It is understood by both of you to be rent.',
    },
    {
      id: 'hold',
      label: 'Hold firm',
      effects: [loyalty('officer', -1)],
      result:
        'You say that the wing cannot afford to lose {dragon}, which is true. {officer} says ‘No, of course’, which is also true, and goes back to the harness.',
    },
  ],
}

const dragonsShare: EventTemplate = {
  id: 'dragons-share',
  category: 'covert',
  title: 'The Dragon’s Share',
  body:
    '{dragon} has heard that prize-money was paid, and wishes to know, very reasonably, which part of it is a dragon’s. There is a gold chain in a jeweller’s window in Dover that {dragon} has lately been flown past twice, slowly.',
  ...staged(
    (s, pick) => (sound(s).length && hands(s).length ? { dragon: pick(sound(s)).id, officer: pick(hands(s)).id } : null),
    (s) => s.coin >= 20,
  ),
  options: [
    {
      id: 'buy',
      label: 'Buy the chain',
      needs: { coin: 20 },
      effects: [coin(-20)],
      result:
        'Twenty guineas buys a chain that would moor a frigate. {dragon} wears it to every meal, and explains to visiting dragons what it cost.',
    },
    {
      id: 'hat',
      label: 'Pass the hat round the crew',
      effects: [loyalty('officer', -1)],
      result:
        'The crew subscribe, having been given to understand that they wished to. {dragon} is delighted with a rather smaller chain. {officer}, who put in a week’s pay, is heard to say that the dragon is better paid than its officers.',
    },
    {
      id: 'crown',
      label: 'Explain that prizes are the Crown’s',
      effects: [mend('dragon', 3)],
      result:
        '‘I do not see that the Crown was there,’ says {dragon}, and declines to fly anywhere until the matter has been thought over properly. This is expected to take some days.',
    },
  ],
}

const sunningRock: EventTemplate = {
  id: 'sunning-rock',
  once: true,
  category: 'covert',
  title: 'The Sunning Rock',
  body:
    'There is one good rock in the clearing, and {b} has taken to lying on it. {a} had it first, and has said so. The two captains have each explained to you, separately and at length, why the other dragon is in the wrong.',
  ...staged((s) => {
    const [a, b] = sound(s)
    return a && b ? { a: a.id, b: b.id } : null
  }),
  options: [
    {
      id: 'a',
      label: 'Give the rock to {a}',
      effects: [mend('b', 3)],
      result:
        '{a} takes possession with dignity. {b} says that it did not want the rock, has never wanted the rock, and will not be flying anywhere this week, thank you.',
    },
    {
      id: 'b',
      label: 'Give the rock to {b}',
      effects: [mend('a', 3)],
      result:
        '{b} stretches out upon it at full length. {a} observes that seniority evidently counts for nothing in this covert, and retires to the far end of the clearing to be wounded about it for some days.',
    },
    {
      id: 'second',
      label: 'Have a second rock hauled up',
      needs: { coin: 15 },
      effects: [coin(-15)],
      result:
        'Eight men, a team of oxen and fifteen guineas bring a boulder up from the quarry. Both dragons inspect it and agree, for once, that it is the inferior rock. Each now wants the old one on principle, but they take turns.',
    },
  ],
}

const funeral: EventTemplate = {
  id: 'funeral',
  category: 'covert',
  title: 'A Corps Funeral',
  weight: 6,
  body:
    '{dead} is to be buried on Thursday in the churchyard below the covert, the vicar having been brought to agree that aviators are Christians. There is a family to be written to. {mourner} has asked what the covert means to do.',
  ...staged((s, pick) => {
    const dead = s.officers.filter((o) => o.status === 'dead' && !s.flags[funeralKey(o.id)])
    return dead.length && hands(s).length ? { dead: dead[0].id, mourner: pick(hands(s)).id } : null
  }),
  options: [
    {
      id: 'handsome',
      label: 'Bury {dead} handsomely',
      needs: { coin: 15 },
      effects: (_s, slots): Effect[] => [coin(-15), loyalty('mourner', 1), flag(funeralKey(slots.dead), 1)],
      result:
        'There is a stone, a volley, and ten guineas a year to the family. The dragons attend at a little distance, with their heads down. {mourner} says only that it was rightly done, and the covert stands the closer for it.',
    },
    {
      id: 'plain',
      label: 'Give the plain Corps service',
      effects: (_s, slots): Effect[] => [flag(funeralKey(slots.dead), 1)],
      result:
        'It is short and correct, and the wind takes most of it. You write to the family yourself, which is harder than paying. The covert goes back to work the next morning, because there is work.',
    },
  ],
}

const passedOver: EventTemplate = {
  id: 'passed-over',
  category: 'covert',
  title: 'Passed Over',
  body:
    '{officer} has said nothing about the last list, and has said it at every meal since. The patrols are flown and the logs are kept, to the letter and not one word beyond. The ensigns have begun to walk round rather than past.',
  ...staged(
    (s, pick) => {
      const sore = freeHands(s).filter((o) => o.rank === 'lieutenant' && o.loyalty <= 0)
      return sore.length ? { officer: pick(sore).id } : null
    },
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'dinner',
      label: 'Stand a dinner in Dover',
      needs: { coin: 10 },
      effects: [coin(-10), loyalty('officer', 1)],
      result:
        'It takes a goose, two bottles and most of an evening, but {officer} is brought to say it all out loud, and is the better for it. So, on the whole, are you.',
    },
    {
      id: 'mention',
      label: 'Give away the credit this month',
      effects: [record('officer', 1, 'Commended for the conduct of the patrols'), renown(-1)],
      result:
        'Your next report gives {officer} the credit for a month of clean patrols, some of which was yours. It reads well in London. It is observed there that the commander appears to have done rather little.',
    },
    {
      id: 'queue',
      label: 'Say that a list is not a queue',
      effects: [loyalty('officer', -1)],
      result:
        'You say that eggs go where the covert’s interest lies, and that sulking is not a qualification. {officer} says ‘Sir’. The logs continue to be kept to the letter.',
    },
  ],
}

const sneeze: EventTemplate = {
  id: 'sneeze',
  category: 'covert',
  title: 'A Sneeze in the Clearing',
  body:
    '{dragon} has a cold, and a dragon’s cold can be heard in the next parish. The surgeon wants a week of rest and hot mash. {dragon} wants it understood that there is nothing whatever the matter, and sneezes a bucket off its hook in saying so.',
  ...staged((s, pick) => (sound(s).length ? { ...people('harcourt'), dragon: pick(sound(s)).id } : null)),
  options: [
    {
      id: 'rest',
      label: 'Rest the dragon',
      effects: [mend('dragon', 3)],
      result:
        '{dragon} submits to a week of mash with the air of a martyr and the appetite of two. The patrols must wait.',
    },
    {
      id: 'physician',
      label: 'Send to London for the physician',
      needs: { coin: 15 },
      effects: [coin(-15)],
      result:
        'The Corps physician comes down post, charges fifteen guineas, and prescribes a mustard plaster the size of a mainsail. {dragon} is cured overnight, chiefly from a wish not to be given another.',
    },
    {
      id: 'cordial',
      label: 'Beg {harcourt}’s West India cordial',
      needs: { tierAtLeast: { figure: 'harcourt', tier: 1 } },
      effects: [tier('harcourt', -1)],
      result:
        '{harcourt} keeps a ship’s surgeon who swears by rum, limes and cayenne, by the gallon. He sends a cask, remarking that he seems to hear from the covert chiefly when it wants something. {dragon} pronounces it excellent and is flying by Thursday.',
    },
  ],
}

const wager: EventTemplate = {
  id: 'ensigns-wager',
  once: true,
  category: 'covert',
  title: 'The Ensigns’ Wager',
  body:
    '{officer} has walked the length of a dragon’s back in flight, unclipped, for a bet of sixpence. This was seen from the ground by the whole covert and by a visiting post-captain, who has not yet shut his mouth.',
  ...staged(
    (s, pick) => (juniors(s).length ? { officer: pick(juniors(s)).id } : null),
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'punish',
      label: 'Punish it as it deserves',
      effects: [loyalty('officer', -1), renown(1)],
      result:
        'A month of harness-cleaning and no flying. The post-captain reports that the Corps keeps better discipline than he had been led to believe. {officer} takes it well on the whole, and badly in particular.',
    },
    {
      id: 'laugh',
      label: 'Laugh, and let it go',
      effects: [loyalty('officer', 1), renown(-1)],
      result:
        'You say that you did worse at that age, which is true. {officer} would now follow you anywhere. The post-captain dines out on the Corps’ notion of discipline for a fortnight.',
    },
    {
      id: 'log',
      label: 'Punish the folly, and log the nerve',
      effects: [record('officer', 1, 'Walked a dragon’s back in flight, for sixpence'), loyalty('officer', -1)],
      result:
        'A month of harness-cleaning, and a line in the covert’s log that a board will read with some interest. {officer} cannot decide whether to be aggrieved or flattered, and settles on aggrieved.',
    },
  ],
}

const lochLaggan: EventTemplate = {
  id: 'loch-laggan',
  category: 'covert',
  title: 'A Place at Loch Laggan',
  body:
    'The training-master at Loch Laggan has one place open on the formation course: six weeks of signals, harness-work and being shouted at by a dragon older than the Union. The Admiralty does not pay the travelling. {officer} has left the notice on your desk, twice.',
  ...staged(
    (s, pick) => (freeHands(s).length ? { ...people('pike', 'fane'), officer: pick(freeHands(s)).id } : null),
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'pay',
      label: 'Pay {officer}’s way north',
      needs: { coin: 15 },
      effects: [coin(-15), record('officer', 1, 'Passed the formation course at Loch Laggan')],
      result:
        '{officer} goes north by the mail and comes back with a certificate, a Scots cold, and a way of looking at your formation-flying that you could do without.',
    },
    {
      id: 'pike',
      label: 'Beg a passage north from {pike}',
      needs: { tierAtLeast: { figure: 'pike', tier: 1 } },
      effects: [tier('pike', -1), record('officer', 1, 'Passed the formation course at Loch Laggan')],
      result:
        '{pike}’s courier is going that way and takes a passenger. He does not refuse you; he observes merely that his wing is not a stage-coach, and you understand that you have had your one ride. {officer} passes the course.',
    },
    {
      id: 'keep',
      label: 'Keep {officer} at the covert',
      effects: [loyalty('officer', -1)],
      result: 
        'The place goes to one of {fane}’s officers, as places do. {officer} takes the notice down again, and is some days in forgetting it.',
    },
  ],
}

const presented: EventTemplate = {
  id: 'presented',
  once: true,
  category: 'covert',
  title: 'Presented to the Duke',
  body:
    'The Duke of York reviews the southern coverts on Friday, and each commander may present one officer by name. Names so given are apt to be remembered at the Horse Guards and repeated at the Admiralty. {a} and {b} have both had their boots blacked since Tuesday.',
  ...staged(
    (s, pick) => {
      const two = twoOf(pick, freeHands(s))
      return two ? { a: two[0].id, b: two[1].id } : null
    },
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'a',
      label: 'Present {a}',
      effects: [record('a', 1, 'Presented to the Duke of York'), loyalty('b', -1)],
      result:
        'His Royal Highness asks {a} two questions about harness and appears to listen to one of the answers. It is enough. {b} holds the horses, and blacks no more boots for anybody.',
    },
    {
      id: 'b',
      label: 'Present {b}',
      effects: [record('b', 1, 'Presented to the Duke of York'), loyalty('a', -1)],
      result:
        'His Royal Highness tells {b} that he once saw a dragon at Windsor, and is told that it must have been very fine. It is enough. {a} holds the horses, and has opinions about it.',
    },
    {
      id: 'neither',
      label: 'Present the covert, and no one name',
      effects: [renown(2), loyalty('a', -1), loyalty('b', -1)],
      result:
        'You say that every officer of the covert does a captain’s duty, and the Duke says it is a very proper sentiment. It is repeated to your credit. {a} and {b} agree, for the first time this month, about something.',
    },
  ],
}

const inspects: EventTemplate = {
  id: 'lordship-inspects',
  once: true,
  category: 'covert',
  title: 'His Lordship Inspects',
  body:
    '{barham} has driven down to see what his interest has bought, and is shown {dragon}. {dragon} looks him over in return and asks, in a carrying voice, why this gentleman does not go and fight the French himself, since he is said to be so anxious about them.',
  ...staged(
    (s, pick) => (sound(s).length ? { ...people('barham'), dragon: pick(sound(s)).id } : null),
    (s) => tierOf(s, 'barham') >= 0,
  ),
  options: [
    {
      id: 'laugh',
      label: 'Laugh, and let it stand',
      effects: [tier('barham', -1), renown(1)],
      result:
        'The crew are still repeating it. {barham} smiles as a man smiles in a division he is about to lose, and remembers an engagement in town.',
    },
    {
      id: 'rebuke',
      label: 'Rebuke {dragon} before him',
      effects: [mend('dragon', 3)],
      result: 
        'The matter passes off, and {barham} drives home no worse disposed than he came. {dragon} is another matter: it was only asking, nobody ever explains anything, and it does not feel in the least like flying.',
    },
    {
      id: 'madeira',
      label: 'Smooth it over with the good Madeira',
      needs: { coin: 10 },
      effects: [coin(-10)],
      result:
        'You explain to {barham} that dragons are literal creatures, and to {dragon}, later, what a patron is. ‘Then he pays for the sheep?’ says {dragon}. ‘He might have said so.’ The Madeira was the last of the case.',
    },
  ],
}

const TABITHA = 'Tabitha Crane'

const tabitha: Extract<Effect, { t: 'join' }> = {
  t: 'join',
  officer: {
    id: 'tabitha',
    name: TABITHA,
    rank: 'ensign',
    gender: 'f',
    skill: 3,
    record: 0,
    loyalty: 1,
    kinOf: null,
  },
}

const runaway: EventTemplate = {
  id: 'runaway',
  category: 'covert',
  title: 'A Runaway',
  once: true,
  body:
    `A girl of twelve has walked from Canterbury to the covert gate to be an aviator. Her name is ${TABITHA}, her uncle the saddler wants her back, and she has already told {dragon} everything that is wrong with its girth-straps. She is right about the girth-straps.`,
  ...staged((s, pick) =>
    atHome(s).length && hands(s).length
      ? { ...people('wetherby'), dragon: pick(atHome(s)).id, officer: pick(hands(s)).id }
      : null,
  ),
  options: [
    {
      id: 'take',
      label: 'Take her on as an ensign',
      effects: [tabitha, tier('wetherby', -1)],
      result: 
        'The saddler complains to the magistrate, the magistrate to the Admiralty, and the complaint comes to rest with {wetherby}, who can find no form for a girl who has enlisted herself. The new ensign sleeps in the harness-loft and already has the ground crew doing as they are told.',
    },
    {
      id: 'indentures',
      label: 'Buy out her indentures',
      needs: { coin: 10 },
      effects: [tabitha, coin(-10)],
      result: 
        'Ten guineas buys out the saddler’s objections and his goodwill besides. The new ensign is entered on the books in the regular way, and {dragon} has new girth-straps by the end of the week.',
    },
    {
      id: 'home',
      label: 'Send her home on the carrier’s cart',
      effects: [loyalty('officer', -1)],
      result:
        'She goes back to Canterbury sitting very upright. {officer}, who came to the Corps in much the same way, thinks that you have thrown away the best ensign of the year, and says so.',
    },
  ],
}

const affair: EventTemplate = {
  id: 'affair-of-honour',
  once: true,
  category: 'covert',
  title: 'An Affair of Honour',
  body:
    '{a} and {b} have quarrelled over a hand of cards, a borrowed pistol-case has been seen, and neither will tell you what was said. A meeting at dawn would cost the covert an officer one way or the other, and the Admiralty its patience.',
  ...staged(
    (s, pick) => {
      const two = twoOf(pick, hands(s))
      return two ? { a: two[0].id, b: two[1].id } : null
    },
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'a',
      label: 'Take {a}’s part',
      effects: [loyalty('a', 1), loyalty('b', -1)],
      result:
        'You hear both and find for {a}. {b} apologises, as ordered, in eleven words, and has plainly kept a good many more in reserve.',
    },
    {
      id: 'b',
      label: 'Take {b}’s part',
      effects: [loyalty('b', 1), loyalty('a', -1)],
      result: 
        'You hear both and find for {b}. {a} apologises, as ordered, and has since been so polite to you that the mess has begun to remark on it.',
    },
    {
      id: 'fists',
      label: 'Let them settle it with fists',
      effects: [renown(-1)],
      result:
        'It lasts four minutes behind the feeding-pens and ends in a draw and a shared bucket of water. They are friends by dinner. A neighbouring squire saw the whole of it from his gig, and the county now knows how the Corps settles its differences.',
    },
  ],
}

const beforeTheBoard: EventTemplate = {
  id: 'before-the-board',
  category: 'covert',
  title: 'A Fortnight Before the List',
  weight: 2,
  body:
    'The list is near, and {officer} is the name most likely to go up from this covert. The board will see a coat, a bow and a record, in about that order. There is still time to improve one of them.',
  ...staged(
    (s, pick) => {
      const ranked = [...freeHands(s)].sort((x, y) => y.record - x.record)
      return ranked.length && sound(s).length ? { officer: ranked[0].id, dragon: pick(sound(s)).id } : null
    },
    (s) => listWithin(s, 4),
  ),
  options: [
    {
      id: 'coat',
      label: 'Buy a coat and a dancing-master',
      needs: { coin: 15 },
      effects: [coin(-15), edge(1)],
      result:
        'Fifteen guineas go to a Dover tailor and a Frenchman who teaches bowing. {officer} can now enter a room without looking for the harness-rings, and the board will notice.',
    },
    {
      id: 'seen',
      label: 'Send {officer} out to be seen',
      effects: [record('officer', 1, 'Took a privateer’s name under fire'), mend('dragon', 3)],
      result:
        '{dragon} carries {officer} close enough to a privateer to read the name on her stern, and comes home with a musket-ball through the wing and a low opinion of the errand. The report reads very well.',
    },
    {
      id: 'record',
      label: 'Let the record speak',
      effects: [loyalty('officer', -1)],
      result: 
        'You tell {officer} that a board worth standing before will know a good officer when it sees one. {officer} would like to believe it, and would have liked the coat better.',
    },
  ],
}

export const COVERT: EventTemplate[] = [
  plainQuestion,
  offerFromKent,
  secondAttachment,
  bench,
  dragonsShare,
  sunningRock,
  funeral,
  passedOver,
  sneeze,
  wager,
  lochLaggan,
  presented,
  inspects,
  runaway,
  affair,
  beforeTheBoard,
]
