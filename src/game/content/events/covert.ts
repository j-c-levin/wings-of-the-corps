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
  lentKey,
  listIn,
  listWithin,
  loyalty,
  absent,
  slight,
  mend,
  people,
  promiseKey,
  record,
  release,
  renown,
  sound,
  staged,
  tierOf,
  unpromised,
  type Chooser,
} from './helpers'

const funeralKey = (officerId: string): string => `funeral:${officerId}`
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
        'You say that a list is decided on the day and not before. {officer} thanks you for your candour, in the voice people keep for thanking surgeons, and is seen that evening reading the Gazette’s list of vacancies in other coverts.',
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
        slight('fane', -1, 'you promised your next egg to his man'),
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
        'You remind {officer} that a transfer wants a commander’s signature, and that yours is not to be had. {officer} stays, as one stays in out of the rain, and lets the mess know that the staying was not by choice. {fane} tells the story at dinner as an instance of your generosity.',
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
        'The order is read and obeyed. {dragon} is pleased to have the arrangement made regular. {officer} salutes, and can be seen that evening looking at the list of eggs pinned up in the mess, as at a ship that has sailed with somebody else aboard.',
    },
    {
      id: 'ask',
      label: 'Ask it as a favour, for one list only',
      effects: fx(hold('officer', 'dragon'), (s, slots) => [flag(lentKey(slots.officer), s.nextList.number)]),
      result:
        'You put it as a service to the covert, to last until the next list has passed and no longer. {officer} takes a day to think and then agrees, on your word. {dragon} is told nothing about the term, dragons having no notion of a lease.',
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
      (o) =>
        s.dragons.some((d) => d.id === o.heldForDragonId) &&
        !s.flags[lentKey(o.id)] &&
        (s.flags[heldKey(o.id)] ?? 0) < s.nextList.number,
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
      id: 'hold',
      label: 'Hold firm',
      effects: [loyalty('officer', -1)],
      result:
        'You say that the wing cannot afford to lose {dragon}, which is true. {officer} says ‘No, of course’, which is also true, and goes back to the harness. It is kept beautifully, by an officer who has stopped expecting anything of you.',
    },
  ],
}

const oneListOnly: EventTemplate = {
  id: 'one-list-only',
  category: 'consequence',
  title: 'For One List Only',
  weight: 40,
  body:
    'You asked {officer} to stand by {dragon} for one list and no longer, and that list has come and gone. {officer} has not mentioned it. The coat for the board has been brushed and hung where you cannot fail to see it.',
  ...staged((s) => {
    const officer = hands(s).find((o) => {
      const since = s.flags[lentKey(o.id)]
      return !!since && since < s.nextList.number && s.dragons.some((d) => d.id === o.heldForDragonId)
    })
    if (!officer) return null
    const dragon = s.dragons.find((d) => d.id === officer.heldForDragonId)!
    return { officer: officer.id, dragon: dragon.id, captain: dragon.captainId }
  }),
  options: [
    {
      id: 'keep',
      label: 'Keep your word',
      effects: (_s, slots) => [release('officer'), loyalty('officer', 1), flag(lentKey(slots.officer), 0)],
      result:
        'You say that the term is up and the lists are open again. {officer} thanks you briefly and goes to see about the coat. {dragon} must take its chance with {captain} as before, and the surgeon shakes his head.',
    },
    {
      id: 'break',
      label: 'Say the covert cannot spare it yet',
      effects: (s, slots) => [
        loyalty('officer', -2),
        flag(lentKey(slots.officer), 0),
        flag(heldKey(slots.officer), s.nextList.number),
      ],
      result:
        'You say that {dragon} cannot be risked and the arrangement must stand. {officer} hears you out, and observes that a favour asked for one list has become an order for all of them. The duty is done to the letter from that day, by someone who looks at you as at a stranger.',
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
        'The crew subscribe, having been given to understand that they wished to. {dragon} is delighted with a rather smaller chain. {officer}, who put in a week’s pay, is heard to say that in this covert the dragon is better paid than its officers, and means it.',
    },
    {
      id: 'crown',
      label: 'Explain that prizes are the Crown’s',
      effects: [absent('dragon', 3)],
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
  ...staged((s, pick) => {
    const [a, b] = sound(s)
    return a && b && hands(s).length ? { a: a.id, b: b.id, officer: pick(hands(s)).id } : null
  }),
  options: [
    {
      id: 'a',
      label: 'Give the rock to {a}',
      effects: [absent('b', 3)],
      result:
        '{a} takes possession with dignity. {b} says that it did not want the rock, has never wanted the rock, and will not be flying anywhere for the present, thank you.',
    },
    {
      id: 'b',
      label: 'Give the rock to {b}',
      effects: [absent('a', 3)],
      result:
        '{b} stretches out upon it at full length. {a} observes that seniority evidently counts for nothing in this covert, and retires to the far end of the clearing to be wounded about it for some days.',
    },
    {
      id: 'second',
      label: 'Have the crew haul up a second rock',
      effects: [loyalty('officer', -1)],
      result:
        'Eight men and a team of oxen bring a boulder up from the quarry, with {officer} in charge and, by the end, in the traces. Both dragons inspect it and agree, for once, that it is the inferior rock; they take turns on the old one. {officer} has a strained back and a settled opinion of commanders who spend their officers on a dragon’s whim.',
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
      id: 'mention',
      label: 'Give away the credit',
      needs: { renown: 2 },
      effects: [
        record('officer', 1, 'Commended for the conduct of the patrols'),
        loyalty('officer', 1),
        renown(-2),
      ],
      result:
        'Your next report gives {officer} the credit for a season of clean patrols, some of which was yours. It reads well in London, where it is observed that the commander appears to have done rather little. {officer} reads the copy twice, and the ensigns find that they may walk past again.',
    },
    {
      id: 'queue',
      label: 'Say that a list is not a queue',
      effects: [loyalty('officer', -1)],
      result:
        'You say that eggs go where the covert’s interest lies, and that sulking is not a qualification. {officer} says ‘Sir’. The logs continue to be kept to the letter, by an officer who has begun to wonder aloud what a berth elsewhere would be like.',
    },
  ],
}

const sneeze: EventTemplate = {
  id: 'sneeze',
  category: 'covert',
  title: 'A Sneeze in the Clearing',
  body:
    '{dragon} has a cold, and a dragon’s cold can be heard in the next parish. The surgeon wants rest and hot mash. {dragon} wants it understood that there is nothing whatever the matter, and sneezes a bucket off its hook in saying so.',
  ...staged((s, pick) => (sound(s).length ? { ...people('harcourt'), dragon: pick(sound(s)).id } : null)),
  options: [
    {
      id: 'rest',
      label: 'Rest the dragon',
      effects: [mend('dragon', 3)],
      result:
        '{dragon} submits to hot mash with the air of a martyr and the appetite of two. The patrols must wait until the surgeon says otherwise.',
    },
    {
      id: 'fly',
      label: 'Take the dragon at its word',
      needs: { renown: 2 },
      effects: [renown(-2)],
      result:
        '{dragon} flies the patrol and sneezes over Dover from two hundred feet, to the lasting injury of a market-day. The mayor has written to the Admiralty, and the Admiralty has written to you. {dragon} maintains that it was dust.',
    },
    {
      id: 'cordial',
      label: 'Beg {harcourt}’s West India cordial',
      needs: { tierAtLeast: { figure: 'harcourt', tier: 1 } },
      effects: [slight('harcourt', -1, 'you begged his West India cordial for a dragon')],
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
        'Harness-cleaning and the dawn watch until further notice. The post-captain reports that the Corps keeps better discipline than he had been led to believe. {officer} takes it well on the whole and badly in particular, and tells the other ensigns that nerve is not wanted here.',
    },
    {
      id: 'laugh',
      label: 'Laugh, and let it go',
      needs: { renown: 1 },
      effects: [loyalty('officer', 1), renown(-1)],
      result:
        'You say that you did worse at that age, which is true. {officer} would now follow you anywhere. The post-captain dines out on the Corps’ notion of discipline all season.',
    },
    {
      id: 'log',
      label: 'Punish the folly, and log the nerve',
      effects: [record('officer', 1, 'Walked a dragon’s back in flight, for sixpence'), loyalty('officer', -1)],
      result:
        'Harness-cleaning until further notice, and a line in the covert’s log that a board will read with some interest. {officer} cannot decide whether to be aggrieved or flattered, settles on aggrieved, and stays so.',
    },
  ],
}

const lochLaggan: EventTemplate = {
  id: 'loch-laggan',
  category: 'covert',
  title: 'A Place at Loch Laggan',
  body:
    'The training-master at Loch Laggan has one place open on the formation course: signals, harness-work and being shouted at by a dragon older than the Union. The Admiralty does not pay the travelling, and it is four hundred miles. {officer} has left the notice on your desk, twice.',
  ...staged((s, pick) =>
    freeHands(s).length && sound(s).length
      ? { ...people('pike', 'fane'), officer: pick(freeHands(s)).id, dragon: pick(sound(s)).id }
      : null,
  ),
  options: [
    {
      id: 'fly',
      label: 'Send {officer} north on {dragon}',
      needs: { freeDragon: true },
      effects: [record('officer', 1, 'Passed the formation course at Loch Laggan'), absent('dragon', 3)],
      result:
        '{dragon} carries {officer} to Scotland and comes home alone, blown, chilled, and of the opinion that it is not a stage-coach. It will want rest and mutton before it is fit for anything. {officer} follows by the mail with a certificate and a way of looking at your formation-flying that you could do without.',
    },
    {
      id: 'pike',
      label: 'Beg a passage north from {pike}',
      needs: { tierAtLeast: { figure: 'pike', tier: 1 } },
      effects: [slight('pike', -1, 'you begged a passage north of him'), record('officer', 1, 'Passed the formation course at Loch Laggan')],
      result:
        '{pike}’s courier is going that way and takes a passenger. {pike} does not refuse you; he observes merely that his wing is not a stage-coach, and you understand that you have had your one ride. {officer} passes the course.',
    },
    {
      id: 'keep',
      label: 'Keep {officer} at the covert',
      effects: [loyalty('officer', -1)],
      result:
        'The place goes to one of {fane}’s officers, as places do. {officer} takes the notice down again, and remarks to the mess that in Kent they send their people north.',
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
        'His Royal Highness asks {a} two questions about harness and appears to listen to one of the answers. It is enough. {b} holds the horses, having learnt which of the two you rate the higher, and blacks no more boots for anybody.',
    },
    {
      id: 'b',
      label: 'Present {b}',
      effects: [record('b', 1, 'Presented to the Duke of York'), loyalty('a', -1)],
      result:
        'His Royal Highness tells {b} that he once saw a dragon at Windsor, and is told that it must have been very fine. It is enough. {a} holds the horses, and has opinions about it which the mess has now heard in full.',
    },
    {
      id: 'neither',
      label: 'Present the covert, and no one name',
      effects: [renown(2), loyalty('a', -1), loyalty('b', -1)],
      result:
        'You say that every officer of the covert does a captain’s duty, and the Duke says it is a very proper sentiment. It is repeated to your credit. {a} and {b} agree, for the first time this season, about something, and it is you.',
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
      effects: [slight('barham', -1, 'you let your dragon mock him and laughed'), renown(1)],
      result:
        'The crew are still repeating it. {barham} smiles as a man smiles in a division he is about to lose, and remembers an engagement in town.',
    },
    {
      id: 'rebuke',
      label: 'Rebuke {dragon} before him',
      effects: [absent('dragon', 3)],
      result: 
        'The matter passes off, and {barham} drives home no worse disposed than he came. {dragon} is another matter: it was only asking, nobody ever explains anything, and it does not feel in the least like flying.',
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
      effects: [tabitha, slight('wetherby', -1, 'you took a runaway girl into the Corps without leave')],
      result: 
        'The saddler complains to the magistrate, the magistrate to the Admiralty, and the complaint comes to rest with {wetherby}, who can find no form for a girl who has enlisted herself. The new ensign sleeps in the harness-loft and already has the ground crew doing as they are told.',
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
        'You hear both and find for {a}. {b} apologises, as ordered, in eleven words, and has plainly kept a good many more in reserve for you.',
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
      needs: { renown: 2 },
      effects: [renown(-2)],
      result:
        'It lasts four minutes behind the feeding-pens and ends in a draw and a shared bucket of water. They are friends by dinner. A neighbouring squire saw the whole of it from his gig, and the county now knows how the Corps settles its differences.',
    },
  ],
}

const beforeTheBoard: EventTemplate = {
  id: 'before-the-board',
  category: 'covert',
  title: 'The List Draws Near',
  weight: 2,
  body:
    'The list is near, and {officer} is the name most likely to go up from this covert. The board will see a coat, a bow and a record, in about that order. There is still time to improve one of them.',
  ...staged(
    (s, pick) => {
      const ranked = [...freeHands(s)].sort((x, y) => y.record - x.record)
      const patrons = s.figures.filter((f) => f.role === 'patron').sort((x, y) => y.tier - x.tier)
      return ranked.length && sound(s).length
        ? { officer: ranked[0].id, dragon: pick(sound(s)).id, patron: patrons[0].id }
        : null
    },
    (s) => listWithin(s, 4),
  ),
  options: [
    {
      id: 'dinner',
      label: 'Ask {patron} to have {officer} to dine',
      needs: { tierAtLeast: { figure: 'patron', tier: 1 } },
      effects: [slight('patron', -1, 'you made a recruiting-office of a dinner-table'), edge(1)],
      result:
        '{patron} gives a dinner at which {officer} is placed beside a commissioner’s wife and talked of as a coming name. It answers very well. {patron} lets you know afterwards that a dinner-table is not a recruiting-office, and that the favour is not one to be asked every season.',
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
        'You tell {officer} that a board worth standing before will know a good officer when it sees one. {officer} would like to believe it, and observes to the mess that other commanders think their candidates worth some trouble.',
    },
  ],
}

const crewChief: EventTemplate = {
  id: 'crew-chiefs-word',
  once: true,
  category: 'covert',
  title: 'The Harness-Master’s Word',
  weight: 12,
  body:
    'The old harness-master, who has kept this clearing under four commanders, stops you by the shed. It was never the French that emptied a covert, he says: an officer slighted twice asks for the transfer form, and one well used will stay through three bad winters. He adds, looking at a buckle, that {officer} has been passed over for the dawn patrol again.',
  ...staged(
    (s) => {
      const crew = [...hands(s)].sort((x, y) => x.loyalty - y.loyalty)
      return crew.length ? { officer: crew[0].id } : null
    },
    (s) => s.dragons.length > 0 && ((s.turn >= 4 && s.turn <= 14) || hands(s).some((o) => o.loyalty < 0)),
  ),
  options: [
    {
      id: 'trust',
      label: 'Give {officer} the dawn patrol',
      needs: { renown: 1 },
      effects: [loyalty('officer', 1), renown(-1)],
      result:
        '{officer} takes out the dawn patrol and brings it home ten minutes late, with every sail counted twice. The Admiralty notes the ten minutes. {officer} notes that the commander was watching, and goes about the clearing like someone who means to stay.',
    },
    {
      id: 'merit',
      label: 'Say that patrols go by merit',
      effects: [loyalty('officer', -1), renown(1)],
      result:
        'The patrol goes to whoever flies it best, and is flown to the minute. {officer} hears of the conversation, as officers do, and is correct with you and nothing more. The harness-master mentions that the last commander left a ream of transfer forms in the shed, should they be wanted.',
    },
  ],
}

const berthElsewhere: EventTemplate = {
  id: 'berth-elsewhere',
  category: 'covert',
  title: 'A Berth Elsewhere',
  body:
    '{officer} has been offered a place at the Admiralty signal-station at Dover: a dry bed, a seat indoors, and promotion without being shot at. The offer was arranged by {foe}, who has no interest in {officer} whatever and a great deal in the gap it would leave. {officer} knows this, and is tempted all the same.',
  ...staged(
    (s, pick) => {
      const foes = s.figures.filter((f) => f.tier <= -2 && f.id !== 'fane')
      if (!foes.length) return null
      const foe = pick(foes).id
      const officers = freeHands(s).filter((o) => o.kinOf !== foe)
      return officers.length ? { foe, officer: pick(officers).id } : null
    },
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'go',
      label: 'Let {officer} go',
      effects: [leave('officer')],
      result:
        '{officer} goes down to Dover with your letter of character, and is sorry, and goes. {foe} asks after the covert at dinner, very kindly, and whether it does not find itself a little short-handed.',
    },
    {
      id: 'outbid',
      label: 'Give {officer} a reason to stay',
      needs: { renown: 3 },
      effects: [
        loyalty('officer', 1),
        record('officer', 1, 'Commended by name to the Admiralty'),
        renown(-3),
      ],
      result:
        'You write {officer} into your next despatch for work that was partly your own, and say before the mess that the covert cannot do without its best. The signal-station is declined. The Admiralty observes that the commander’s share of the work seems to be shrinking; {foe} had hoped for a gap, and must be content with that.',
    },
    {
      id: 'forbid',
      label: 'Refuse to sign the release',
      effects: [loyalty('officer', -1), renown(-1)],
      result:
        'You remind {officer} that nobody leaves a covert without the commander’s hand to it. {officer} stays, and makes no secret that it is the signature and not the commander that keeps an officer here. {foe} tells the story at the Admiralty as an instance of how you hold your people.',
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
  crewChief,
  berthElsewhere,
  oneListOnly,
]
