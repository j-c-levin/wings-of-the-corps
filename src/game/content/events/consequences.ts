import type { Effect, EventTemplate, GameState, Officer } from '../../types'
import { ALL_ORDERS } from '../orders'
import { BARNABY_ID, SAFE } from './favours'
import {
  atHome,
  coin,
  flag,
  earn,
  edge,
  flewPrivateErrandSince,
  fx,
  hands,
  leave,
  loyalty,
  people,
  promiseDue,
  promiseKey,
  queue,
  record,
  renown,
  tierOf,
  staged,
  slight,
  warm,
} from './helpers'

const queuedOnly = { when: () => false }

const hostRemembers: EventTemplate = {
  id: 'host-remembers',
  category: 'consequence',
  title: 'Two Cards Again',
  body:
    'Neither {barham} nor {ashcombe} has forgotten the Thursday on which you were on duty. Each has now asked you for Saturday, and each has taken care to learn that the other has asked. The Channel, both notes observe, may surely be trusted to stay where it is for one evening.',
  ...queuedOnly,
  cast: () => people('ashcombe', 'barham'),
  options: [
    {
      id: 'barham',
      label: 'Dine with {barham}',
      effects: [slight('ashcombe', -1, 'you sat at another’s table a second time')],
      result:
        '{barham} receives you as a man receives a debt paid late: correctly, and without thanks. {ashcombe} kept your place empty until the soup, so that her guests might see it, and has told every one of them whose it was.',
    },
    {
      id: 'ashcombe',
      label: 'Go to {ashcombe}',
      effects: [slight('barham', -1, 'you went to another’s rout a second time')],
      result:
        '{ashcombe} forgives you by degrees over four rubbers of whist, and counts the evening as no more than her due. {barham} dined beside an empty chair for the second time, and tells his club that he does not lay a third place for an aviator.',
    },
    {
      id: 'duty',
      label: 'Plead duty a second time',
      effects: [renown(1), slight('ashcombe', -1, 'you pleaded duty to her twice'), slight('barham', -1, 'you pleaded duty to him twice')],
      result:
        'You fly the patrol again, and it is noticed at the Admiralty that the covert is never off its station. It is noticed in Mayfair too. {ashcombe} writes that she will not trouble you again, and {barham} does not write at all.',
    },
  ],
}

const clerkTalks: EventTemplate = {
  id: 'clerk-talks',
  category: 'consequence',
  title: 'The Clerk’s New Watch',
  body:
    'The junior clerk in {wetherby}’s office has bought a watch, a waistcoat and a share in a lottery ticket, all in one week. {wetherby} has asked him where an Admiralty clerk comes by fifteen guineas. The clerk, who is not a brave man, has told him.',
  ...queuedOnly,
  cast: () => people('wetherby'),
  options: [
    {
      id: 'own',
      label: 'Own that you paid him',
      effects: [slight('wetherby', -2, 'you bought one of his clerks')],
      result:
        'You write that the money was yours and the question was yours. {wetherby} replies in his own hand that he had thought better of you, and that he will read your returns in future as he reads a tradesman’s bill. The clerk keeps his place.',
    },
    {
      id: 'deny',
      label: 'Deny it, and let the clerk answer',
      effects: [slight('wetherby', -1, 'you lied to him about his clerk'), renown(-2)],
      result:
        'Your word is taken against a clerk’s, as it was bound to be, and he is turned out without a character. {wetherby} believes you officially, and no further. The other clerks, who copy every paper that bears your name, believe the clerk.',
    },
  ],
}

const pikeLearns: EventTemplate = {
  id: 'pike-learns',
  category: 'consequence',
  title: 'A Square Hand',
  body:
    'A letter comes from the north in {pike}’s square hand, and it is not a patrol report. One of his packets has turned up in the Kent mess, annotated by {fane}, and he would be glad to know how it got there.',
  ...queuedOnly,
  cast: () => people('pike', 'fane', 'wetherby'),
  options: [
    {
      id: 'own',
      label: 'Own it, and ask his pardon',
      effects: [slight('pike', -1, 'you sold his packets to Kent'), renown(-1)],
      result:
        'You write that it was done for money and ought not to have been. {pike} replies in one line that he is obliged to you for the truth. He sends no more packets, and the story travels.',
    },
    {
      id: 'clerk',
      label: 'Blame a careless clerk',
      effects: fx(slight('pike', -2, 'you sold his packets to Kent and blamed a clerk'), (s) => (tierOf(s, 'pike') <= -3 ? [renown(-1)] : [])),
      result:
        '{pike} has the covering note, in your hand, with the price upon it. He does not reply. In the north your name is now mentioned occasionally, which from that wing is no compliment.',
    },
    {
      id: 'thief',
      label: 'Say that {fane} had them stolen',
      effects: fx(
        slight('pike', -1, 'you sold his packets to Kent'),
        slight('fane', -1, 'you called him a thief to {pike}'),
        (s) => (tierOf(s, 'pike') <= -3 && tierOf(s, 'fane') <= -3 ? [renown(-1)] : []),
      ),
      result:
        '{pike} half believes it. {fane}, who paid good money and is now called a thief for his pains, believes nothing of the kind.',
    },
  ],
}

const packetNoticed: EventTemplate = {
  id: 'packet-noticed',
  category: 'consequence',
  title: 'A Dragon over Bath',
  body:
    'A dragon was seen over Bath on no errand that anyone can find in the books, and {cray} has asked whose it was. It was yours. He would now like to know whose letter it carried.',
  ...queuedOnly,
  cast: () => people('wetherby', 'cray'),
  options: [
    {
      id: 'name',
      label: 'Name {wetherby}',
      effects: fx(warm('cray'), slight('wetherby', -2, 'you named him over the packet to Bath')),
      result:
        '{cray} has waited eleven years to catch the Secretary in an irregularity, and is almost fond of you for it. {wetherby} keeps his place, barely, and will remember who gave him up for as long as he keeps anything.',
    },
    {
      id: 'own',
      label: 'Say the letter was your own',
      needs: { renown: 3 },
      effects: [renown(-3), earn('wetherby')],
      result:
        'You are reprimanded in writing, and the reprimand is entered. {wetherby} countersigns it without a tremor, and a week later lets you know through a third party that he considers himself very much in your debt.',
    },
    {
      id: 'silence',
      label: 'Decline to say',
      effects: [slight('cray', -1, 'you would not tell him who flew to Bath'), renown(-1)],
      result:
        'You reply that it was a private matter. {cray} calls this insolence. {wetherby} breathes again, and supposes that you were only being prudent on your own account.',
    },
  ],
}

const loanDue: EventTemplate = {
  id: 'loan-due',
  category: 'consequence',
  title: 'The Quarter Day',
  body:
    '{wexford}’s clerk presents himself with your note of hand for thirty guineas, and a receipt already written out. He has the air of a man with other calls to make, most of them upon the peerage.',
  ...queuedOnly,
  cast: () => people('wexford', 'wetherby', 'fane'),
  options: [
    {
      id: 'pay',
      label: 'Pay in full',
      needs: { coin: 30 },
      effects: [coin(-30), flag('loan', 0)],
      result:
        'The clerk bows and goes. {wexford} sends word that it is a pleasure to do business with a commander who knows what a quarter day is.',
    },
    {
      id: 'defer',
      label: 'Ask for another month',
      effects: [slight('wexford', -1, 'you asked her for more time on the note'), queue('loan-called', 4)],
      result:
        'The clerk writes ‘deferred’ across the note in red. {wexford} says nothing whatever about it, and charges you for the silence.',
    },
    {
      id: 'service',
      label: 'Offer her a dragon’s services',
      needs: { freeDragon: true },
      effects: [slight('wetherby', -1, 'you lent a King’s dragon to settle a private debt'), flag('loan', 0)],
      result:
        'Her bank’s letters reach Amsterdam two days ahead of every other house in the City, on a dragon the books show as exercising. {wetherby} audits the books. The note comes back to you torn across.',
    },
  ],
}

const loanCalled: EventTemplate = {
  id: 'loan-called',
  category: 'consequence',
  title: 'The Note Is Called',
  body:
    'The month is up. {wexford}’s clerk is back, and this time he has brought a second gentleman, who looks at the harness as though he were pricing it.',
  ...queuedOnly,
  cast: () => people('wexford', 'wetherby', 'fane'),
  options: [
    {
      id: 'pay',
      label: 'Pay the thirty guineas',
      needs: { coin: 30 },
      effects: [coin(-30), flag('loan', 0)],
      result:
        'It is paid, late, and the second gentleman goes away disappointed. {wexford} takes the money and keeps her opinion.',
    },
    {
      id: 'protest',
      label: 'Let the note go to protest',
      effects: [slight('wexford', -2, 'you let her note go to protest'), renown(-2), flag('loan', 0)],
      result:
        '{wexford} does not raise her voice. She sells your note to {fane} at a discount, and he has it framed. The City knows by Thursday that the covert does not pay.',
    },
  ],
}

const barhamCallsIn: EventTemplate = {
  id: 'barham-calls-in',
  category: 'consequence',
  title: 'The Service Falls Due',
  body:
    '{barham} has decided what the service is to be. A protégé of {ashcombe}’s is up for a place at the Board of Ordnance, and you are to say at the Admiralty, where it will carry, that the man is unfit. You have never met him.',
  ...queuedOnly,
  cast: () => people('barham', 'ashcombe'),
  options: [
    {
      id: 'say',
      label: 'Say it',
      effects: [slight('ashcombe', -1, 'you said Barham’s piece against her')],
      result:
        'You say it, to two commissioners and a clerk, and the protégé is passed over. {barham} considers the account closed. {ashcombe}, who has the whole story by nightfall, considers hers opened.',
    },
    {
      id: 'money',
      label: 'Offer him money after all',
      needs: { coin: 25 },
      effects: [coin(-25), slight('barham', -1, 'you offered him money in place of service')],
      result:
        'He takes it, at a price that has risen since you first declined to pay: twenty-five guineas to the election fund. {barham} remarks that he prefers a friend who knows his own mind the first time, and that he will not trouble you with a choice again.',
    },
    {
      id: 'refuse',
      label: 'Refuse outright',
      effects: [slight('barham', -2, 'you refused him the service you owed')],
      result:
        '{barham} reminds you, without heat, that you named the terms yourself. A commander who will pay neither in coin nor in kind is, in his experience, simply a commander who will not pay.',
    },
  ],
}

const barnabyServing = (s: GameState): boolean => hands(s).some((o) => o.id === BARNABY_ID)

const signalBook: EventTemplate = {
  id: 'signal-book',
  category: 'consequence',
  title: '{barnaby} and the Signal-Book',
  once: true,
  weight: 40,
  body:
    '{barnaby} has lost the covert’s signal-book at hazard to a lieutenant of Marines, who offers it back for ten guineas and thinks the whole affair a great joke. The Admiralty would not. {harcourt} has not been told.',
  ...staged(
    (s, pick) => {
      const others = hands(s).filter((o) => o.id !== BARNABY_ID)
      return others.length ? { ...people('harcourt'), barnaby: BARNABY_ID, officer: pick(others).id } : null
    },
    (s) => barnabyServing(s) && !!s.flags.barnaby && s.turn >= s.flags.barnaby + 4,
  ),
  options: [
    {
      id: 'redeem',
      label: 'Buy it back and say nothing',
      needs: { coin: 10 },
      effects: (s) => [coin(-10), loyalty('officer', -1), flag('barnaby-kept', s.turn)],
      result:
        'The book is redeemed for ten guineas and {barnaby} for nothing at all, and {harcourt} never hears a word of it. {officer}, who has stood the boy’s watches for a month, sees him bought out of trouble with the covert’s money, and tells the mess whose nephew it pays to be.',
    },
    {
      id: 'uncle',
      label: 'Lay it before {harcourt}',
      needs: { renown: 2 },
      effects: fx(warm('harcourt'), renown(-2), (s) => [flag('barnaby-kept', s.turn)]),
      result:
        '{harcourt} pays the Marine himself and is touched that you kept the boy on. He is so loud in his gratitude at his club that the Admiralty learns a signal-book was staked at hazard, and wishes to know whose.',
    },
    {
      id: 'home',
      label: 'Send the boy home',
      effects: [leave('barnaby'), slight('harcourt', -1, 'you sent his boy home in disgrace'), loyalty('officer', 1)],
      result:
        '{barnaby} is returned to his uncle with his trunks, his pointer and a civil letter. {harcourt} reads the letter as a judgment on the family, which it is. {officer}, who has been doing the boy’s watches for a month, thinks the better of you.',
    },
  ],
}

const makingOfBarnaby: EventTemplate = {
  id: 'making-of-barnaby',
  category: 'consequence',
  title: 'The Making of {barnaby}',
  once: true,
  weight: 40,
  body:
    'Something has happened to {barnaby}. When a carabiner parted on {dragon}’s harness on Tuesday he was first aloft, and held a topman by the belt until the others reached them. He has asked that his uncle not be told, which is the most surprising part.',
  ...staged(
    (s) => (atHome(s).length ? { ...people('harcourt'), barnaby: BARNABY_ID, dragon: atHome(s)[0].id } : null),
    (s) => barnabyServing(s) && !!s.flags['barnaby-kept'] && s.turn >= s.flags['barnaby-kept'] + 5,
  ),
  options: [
    {
      id: 'log',
      label: 'Log it, and respect his wish',
      effects: [record('barnaby', 1, 'Held a topman by the belt when the harness parted'), loyalty('barnaby', 1)],
      result:
        'It goes into the covert’s log in four lines and nowhere else. {barnaby} reads the entry, goes scarlet, and is found an hour later teaching the new runners their knots.',
    },
    {
      id: 'write',
      label: 'Write to {harcourt} regardless',
      effects: [earn('harcourt'), loyalty('barnaby', -1)],
      result:
        '{harcourt} has your letter read aloud at dinner and is not quite steady in the voice afterwards. {barnaby} receives eleven pages from his uncle and a gold watch, and does not thank you for either.',
    },
    {
      id: 'mess-fund',
      label: 'Write, with a word about the mess fund',
      effects: [coin(20), loyalty('barnaby', -1)],
      result:
        '{harcourt} sends twenty guineas by return, for the covert that made a man of his nephew. {barnaby} learns what his good conduct fetched, and is quiet about it in a way he was not before.',
    },
  ],
}

const due = (s: GameState, outcome: 'kept' | 'broken', kin: boolean): Officer[] =>
  s.officers.filter(
    (o) => o.status === 'serving' && (o.kinOf !== null) === kin && promiseDue(s, o) === outcome,
  )

const settled = (key: string) => (_s: GameState, slots: Record<string, string>): Effect => flag(promiseKey(slots[key]), 0)

const promiseKept: EventTemplate = {
  id: 'kin-promise-kept',
  category: 'consequence',
  title: 'A Word Kept',
  weight: 40,
  body:
    '{patron} has had the whole history of the list from three people, and all three agree that you sent up {kin} as you said you would. It is allowed on all sides that your word, once given, is good.',
  ...staged((s) => {
    const kin = due(s, 'kept', true)[0]
    return kin ? { kin: kin.id, patron: kin.kinOf! } : null
  }),
  options: [
    {
      id: 'thanks',
      label: 'Take the thanks',
      effects: (s, slots) => [tierOf(s, slots.patron) < 3 ? earn('patron') : edge(1), settled('kin')(s, slots)],
      result:
        '{patron} says, before witnesses, that you are a person to be relied upon. It will be remembered the next time you have something to ask.',
    },
    {
      id: 'expenses',
      label: 'Mention the covert’s expenses',
      effects: (s, slots) => [coin(25), settled('kin')(s, slots)],
      result:
        'A draft for twenty-five guineas arrives, described as a contribution to the mess. The gratitude it replaces would perhaps have kept longer.',
    },
  ],
}

const promiseBroken: EventTemplate = {
  id: 'kin-promise-broken',
  category: 'consequence',
  title: 'A Word Broken',
  weight: 40,
  body:
    'The list has come and gone, and {kin}’s was not the name you sent up. {patron} had told half London that the matter was settled, and now has the pleasure of explaining to the same half that it was not.',
  ...staged((s) => {
    const kin = due(s, 'broken', true)[0]
    return kin ? { kin: kin.id, patron: kin.kinOf! } : null
  }),
  options: [
    {
      id: 'apologise',
      label: 'Call, and apologise',
      effects: (s, slots) => [slight('patron', -1, 'you broke your word over {kin}'), renown(-2), settled('kin')(s, slots)],
      result:
        'You are kept waiting forty minutes in the hall and then forgiven in four, coldly. The story of the forty minutes is all over town by supper.',
    },
    {
      id: 'stand',
      label: 'Stand on your judgment',
      effects: (s, slots) => [slight('patron', -2, 'you broke your word over {kin} and called it judgment'), settled('kin')(s, slots)],
      result:
        'You write that a commander chooses as the service requires. {patron} does not answer the letter. People who did not care for you before now have somewhere to dine.',
    },
  ],
}

const stoodAndLost: EventTemplate = {
  id: 'stood-and-lost',
  category: 'consequence',
  title: 'Stood, and Passed Over',
  weight: 40,
  body:
    'You promised {officer} the list, and you kept your word: the name went up, and the board preferred others. {officer} has taken it like an officer, which is to say silently. What the covert waits to learn is whether the promise was for one list or for an egg.',
  ...staged((s) => {
    const officer = due(s, 'kept', false).find((o) => o.rank !== 'captain')
    return officer ? { officer: officer.id } : null
  }),
  options: [
    {
      id: 'again',
      label: 'Promise the next list as well',
      effects: (s, slots) => [loyalty('officer', 1), flag(promiseKey(slots.officer), s.nextList.number)],
      result:
        'You say that the name goes up again, and as often as it takes. {officer} thanks you in four words and goes back to work with rather more spring than the work requires.',
    },
    {
      id: 'open',
      label: 'Say the next name is open',
      effects: (s, slots) => [loyalty('officer', -1), settled('officer')(s, slots)],
      result:
        'You say that the promise was kept and the next list is a new question. {officer} allows that this is fair. It is the kind of fairness that is remembered, and {officer} is seen to remember it at every meal.',
    },
  ],
}

const harriet = (s: GameState): Officer | undefined => s.officers.find((o) => o.id === 'harriet')

function harrietInDanger(s: GameState): boolean {
  if (harriet(s)?.status !== 'serving') return false
  const hers = new Set(s.dragons.filter((d) => d.captainId === 'harriet').map((d) => d.id))
  return s.active.some(
    (a) =>
      ALL_ORDERS.find((o) => o.id === a.templateId)?.stakes !== 'wounds' &&
      (a.riderId === 'harriet' || a.dragonIds.some((id) => hers.has(id))),
  )
}

const auntHears: EventTemplate = {
  id: 'aunt-hears',
  category: 'consequence',
  title: 'Word Reaches Berkeley Square',
  weight: 40,
  body:
    '{harriet} is at this moment somewhere over the French coast, on an order of the kind you gave your word she would be kept from. {ashcombe} has heard of it already, from somebody at the Admiralty who ought to know better. Her carriage is in the lane.',
  when: (s) => !!s.flags[SAFE] && harrietInDanger(s),
  cast: () => people('ashcombe', 'harriet'),
  options: [
    {
      id: 'renew',
      label: 'Beg her pardon, and renew the promise',
      effects: [slight('ashcombe', -1, 'you broke your promise for her niece')],
      result:
        'You say that it was necessity, and will not happen again. {ashcombe} accepts this as she would accept a second-best bonnet, and observes that a word given twice has generally been broken once.',
    },
    {
      id: 'withdraw',
      label: 'Tell her the promise is withdrawn',
      effects: [slight('ashcombe', -2, 'you withdrew your promise for her niece'), loyalty('harriet', 1), flag(SAFE, 0)],
      result:
        'You say that her niece is a King’s officer, and that you were wrong ever to promise otherwise. {ashcombe} leaves without her tea. The covert has the story before her carriage is out of the lane, and it will be waiting for {harriet}.',
    },
  ],
}

const auntMourns: EventTemplate = {
  id: 'aunt-mourns',
  category: 'consequence',
  title: 'A Call in Berkeley Square',
  once: true,
  weight: 40,
  body:
    'You promised {ashcombe} that {harriet} would be kept from the shooting, and {harriet} did not come home. The letter that must now be written is not one the Admiralty’s forms provide for.',
  when: (s) => !!s.flags[SAFE] && harriet(s)?.status === 'dead',
  cast: () => people('ashcombe', 'harriet'),
  options: [
    {
      id: 'call',
      label: 'Go to her yourself',
      effects: [slight('ashcombe', -2, 'you lost her niece'), renown(-1), flag(SAFE, 0)],
      result:
        'You go up to town and say it to her face, which takes a morning. {ashcombe} hears you to the end and rings for the footman. The covert flew without its commander that day, and she will not be at home to you again this season.',
    },
    {
      id: 'write',
      label: 'Write, and stay with the covert',
      effects: [slight('ashcombe', -3, 'you lost her niece and sent a letter'), flag(SAFE, 0)],
      result:
        'You write four lines, there being no more to say. They come back unopened, under cover from her man of business. {ashcombe} has taken up the Corps as a subject, and you as her text.',
    },
  ],
}

const wordToAnOfficer: EventTemplate = {
  id: 'word-to-an-officer',
  category: 'consequence',
  title: 'Your Word to {officer}',
  weight: 40,
  body:
    'You promised {officer} the next list, and the next list has been and gone with another name upon it. There has been no reproach. There has merely been a request, in writing, for a copy of the covert’s transfer forms.',
  ...staged((s) => {
    const officer = due(s, 'broken', false).find((o) => o.rank !== 'captain')
    return officer ? { officer: officer.id } : null
  }),
  options: [
    {
      id: 'amends',
      label: 'Make amends in your next despatch',
      needs: { renown: 2 },
      effects: (s, slots) => [
        record('officer', 1, 'Commended by name to the Admiralty'),
        renown(-2),
        settled('officer')(s, slots),
      ],
      result:
        'You cannot give back the list, so you give what a commander can: the season’s best work, in the despatch, under {officer}’s name and not your own. The Admiralty reads it and wonders what the commander was doing. The forms are not mentioned again.',
    },
    {
      id: 'again',
      label: 'Promise again, and mean it',
      effects: (s, slots) => [loyalty('officer', -1), flag(promiseKey(slots.officer), s.nextList.number)],
      result:
        '{officer} looks at you for some time and says that a second promise is worth what the first was, until it is kept. The covert has heard you give it, and has heard how it was received.',
    },
    {
      id: 'service',
      label: 'Say that the service came first',
      effects: (s, slots) => [loyalty('officer', -2), renown(1), settled('officer')(s, slots)],
      result: 
        'You say that a commander sends up the name the covert needs, and makes no apology for it. It is thought very firm at the Admiralty. {officer} hears it standing, and goes to find a pen.',
    },
  ],
}

const pledgeBroken: EventTemplate = {
  id: 'pledge-broken',
  category: 'consequence',
  title: 'A Name on a Paper',
  weight: 40,
  body:
    'A dragon of yours has been off on a private errand, and your name is on {cray}’s paper against exactly that. He has the paper on his desk and the report of the errand beside it, squared up edge to edge.',
  when: (s) => !!s.flags.pledge && flewPrivateErrandSince(s, s.flags.pledge),
  cast: () => people('cray'),
  options: [
    {
      id: 'own',
      label: 'Own the fault',
      effects: [slight('cray', -1, 'you broke your word on his paper'), renown(-2), flag('pledge', 0)],
      result:
        'You say that you signed and that you broke it. {cray} strikes your name off the paper with one stroke and says that he prefers a plain sinner to a clever one, though not by much.',
    },
    {
      id: 'friends',
      label: 'Say a covert cannot live without friends',
      effects: [slight('cray', -2, 'you broke your word on his paper, and argued for it'), flag('pledge', 0)],
      result:
        '{cray} hears the whole argument and then asks why, in that case, you signed. There is no good answer, and he does not wait for a bad one.',
    },
  ],
}

const transfer: EventTemplate = {
  id: 'request-for-transfer',
  category: 'consequence',
  title: 'A Request for Transfer',
  weight: 40,
  body:
    '{officer} has put in for a transfer, on the proper form, with the reason given as ‘the good of the service’. The handwriting is very steady. It is the letter of someone who has stopped being angry and begun making arrangements.',
  ...staged((s) => {
    const leaving = hands(s).find((o) => o.loyalty <= -2)
    return leaving ? { officer: leaving.id } : null
  }),
  options: [
    {
      id: 'sign',
      label: 'Sign it',
      effects: [leave('officer')],
      result:
        '{officer} goes north on the Tuesday mail with one trunk, and shakes your hand at the gate, correctly. An officer slighted once too often does not sulk, but goes. The covert watches the coach out of sight and then looks, for a moment, at you.',
    },
    {
      id: 'amends',
      label: 'Mend it, at your own expense',
      needs: { renown: 3 },
      effects: [
        loyalty('officer', 2),
        record('officer', 1, 'Commended by name to the Admiralty'),
        renown(-3),
      ],
      result:
        'You offer a line in the despatch, a better berth and an apology before the mess, in ascending order of difficulty. {officer} hears all three and withdraws the form. It goes into a drawer and not into the fire, and the Admiralty wonders at a commander who commends the officer he very nearly lost.',
    },
    {
      id: 'refuse',
      label: 'Refuse to forward it',
      needs: { renown: 2 },
      effects: [renown(-2), loyalty('officer', 1)],
      result:
        '{officer} appeals over your head, is refused there too, and stays on at the covert because there is nowhere else to stay, which is not at all the same as staying. The Admiralty has made a note of a commander whose officers write to it.',
    },
  ],
}

export const CONSEQUENCES: EventTemplate[] = [
  hostRemembers,
  clerkTalks,
  pikeLearns,
  packetNoticed,
  loanDue,
  loanCalled,
  barhamCallsIn,
  signalBook,
  makingOfBarnaby,
  promiseKept,
  promiseBroken,
  wordToAnOfficer,
  stoodAndLost,
  auntHears,
  auntMourns,
  pledgeBroken,
  transfer,
]
