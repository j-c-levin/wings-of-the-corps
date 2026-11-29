import type { Effect, EventTemplate, GameState, Officer } from '../../types'
import {
  coin,
  earn,
  edge,
  flag,
  freeHands,
  fx,
  hands,
  juniors,
  listAhead,
  listWithin,
  loyalty,
  people,
  promiseKey,
  queue,
  record,
  renown,
  staged,
  tier,
  tierOf,
  unpromised,
  warm,
} from './helpers'

export const BARNABY_ID = 'barnaby'
export const SAFE = 'safe:harriet'

const BARNABY = 'Barnaby Harcourt'

const barnaby: Extract<Effect, { t: 'join' }> = {
  t: 'join',
  officer: {
    id: BARNABY_ID,
    name: BARNABY,
    rank: 'ensign',
    gender: 'm',
    skill: 1,
    record: 0,
    loyalty: 0,
    kinOf: 'harcourt',
  },
}

const promisingBoy: EventTemplate = {
  id: 'promising-boy',
  category: 'favour',
  title: 'A Promising Boy',
  once: true,
  body:
    `{harcourt} has a nephew of fifteen, ${BARNABY}, who has been asked to leave Harrow over a matter of a pig in the chapel. His uncle thinks the Corps would be the making of him, and that an uncle’s gratitude is a thing worth having.`,
  ...staged(
    (s, pick) => (hands(s).length ? { ...people('harcourt'), officer: pick(hands(s)).id } : null),
    (s) => tierOf(s, 'harcourt') >= 0 && tierOf(s, 'harcourt') < 2 && s.dragons.length > 0,
  ),
  options: [
    {
      id: 'take',
      label: 'Take the boy as an ensign',
      effects: fx(barnaby, warm('harcourt'), loyalty('officer', -1), (s) => [flag('barnaby', s.turn)]),
      result: 
        `${BARNABY} arrives with three trunks, a fowling-piece and a pointer bitch, and {harcourt} wrings your hand. {officer}, who came up from runner the long way, is told to show the boy his hammock, and does it without a word.`,
    },
    {
      id: 'premium',
      label: 'Take him, and name a premium',
      effects: fx(barnaby, coin(20), loyalty('officer', -1), (s) => [flag('barnaby', s.turn)]),
      result: 
        'You observe that an ensign’s berth costs the covert money, and {harcourt}, who respects a bargain, pays twenty guineas down and considers the account settled. The boy arrives with three trunks and a pointer bitch, and {officer} is told off to carry the trunks.',
    },
    {
      id: 'decline',
      label: 'Decline the honour',
      effects: [tier('harcourt', -1)],
      result:
        'You write that the Corps takes its ensigns at seven and cannot begin on a boy of fifteen. This is true, and {harcourt} knows that exceptions are made every week for other men’s nephews.',
    },
  ],
}

const privatePacket: EventTemplate = {
  id: 'private-packet',
  once: true,
  category: 'favour',
  title: 'A Private Packet',
  body:
    '{wetherby}, who has never in his life sent a letter by any channel but the proper one, asks whether your courier might carry a small packet to a lady in Bath. It is not Admiralty business. He would be obliged if it did not become so.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'wetherby') >= 0,
  cast: () => people('wetherby', 'cray'),
  options: [
    {
      id: 'carry',
      label: 'Carry it',
      needs: { freeDragon: true },
      effects: fx(warm('wetherby'), queue('packet-noticed', 4)),
      result:
        'The packet reaches Bath before the lady has breakfasted. {wetherby} thanks you in a note that is unsigned, undated, and to be burnt, he trusts, on reading.',
    },
    {
      id: 'post',
      label: 'Send it express, at your own cost',
      needs: { coin: 5 },
      effects: [coin(-5)],
      result:
        'You pay for an express rider and tell him so. {wetherby} is relieved and faintly disappointed, like a man who has been talked out of a duel.',
    },
    {
      id: 'regulation',
      label: 'Remind him of the regulation',
      effects: [tier('wetherby', -1)],
      result:
        'You quote him his own circular on private correspondence. He agrees with every word of it, coldly, and the packet goes by the mail.',
    },
  ],
}

const loan: EventTemplate = {
  id: 'wexford-terms',
  category: 'favour',
  title: '{wexford}’s Terms',
  body:
    'It has come to {wexford}’s notice, as such things do, that the covert’s purse is light. She offers twenty-five guineas until the quarter, on a note of hand, at what she calls the rate for friends and other people call usury.',
  when: (s) => s.coin < 20 && tierOf(s, 'wexford') >= 0 && !s.flags.loan && s.dragons.length > 0,
  cast: () => people('wexford', 'wetherby', 'fane'),
  options: [
    {
      id: 'borrow',
      label: 'Take 25 now, and owe her 30',
      effects: [coin(25), flag('loan', 1), queue('loan-due', 7)],
      result:
        'You sign for thirty to receive twenty-five. {wexford} sands the note herself and wishes you good hunting.',
    },
    {
      id: 'friendship',
      label: 'Borrow 30 on friendship, owing 30',
      needs: { tierAtLeast: { figure: 'wexford', tier: 2 } },
      effects: [coin(30), flag('loan', 1), queue('loan-due', 7)],
      result:
        'She tears up the first note and writes another without the interest: thirty lent, thirty owed. ‘I do not make a habit of it,’ she says, ‘so pray do not tell the peerage.’',
    },
    {
      id: 'decline',
      label: 'Decline with thanks',
      effects: [],
      result:
        'You tell her that the covert will manage. ‘They all say so in the first quarter,’ says {wexford}, quite kindly.',
    },
  ],
}

const lordshipsShare: EventTemplate = {
  id: 'lordships-share',
  category: 'favour',
  title: 'His Lordship’s Share',
  body:
    '{barham} congratulates you on the prize-money, with the particular warmth of a man who believes he procured the orders that earned it. He mentions that his friends in the Corps have generally found it natural to remember him at such moments.',
  when: (s) => s.coin >= 20 && tierOf(s, 'barham') >= 0,
  cast: () => people('barham', 'ashcombe'),
  options: [
    {
      id: 'pay',
      label: 'Send him fifteen guineas',
      needs: { coin: 15 },
      effects: fx(coin(-15), warm('barham')),
      result:
        'It goes as a subscription to his election fund, which is how these things are entered. {barham} finds you a very promising officer.',
    },
    {
      id: 'service',
      label: 'Offer a service in place of money',
      effects: [queue('barham-calls-in', 5)],
      result:
        '{barham} considers, and says that a service will do very well, and that he will let you know which. He has the look of a man laying down a bottle to improve.',
    },
    {
      id: 'keep',
      label: 'Keep the money',
      effects: [tier('barham', -1)],
      result:
        'You thank him for his good wishes and send nothing. {barham} is not so vulgar as to mention it again. He mentions you a good deal less, too.',
    },
  ],
}

const kinToPromise = (s: GameState): Officer[] =>
  freeHands(s).filter(
    (o) => o.kinOf !== null && unpromised(s, o) && s.figures.some((f) => f.id === o.kinOf && f.tier >= -1),
  )

const wordAboutKin: EventTemplate = {
  id: 'word-about-kin',
  category: 'favour',
  title: 'A Word About {kin}',
  weight: 2,
  body:
    '{patron} writes at more length than usual. There is to be a list shortly, {kin} is not growing any younger, and it would be taken very kindly indeed if {kin}’s were the name you sent up. A plain yes is hoped for.',
  ...staged(
    (s, pick) => {
      const kin = kinToPromise(s)
      if (!kin.length) return null
      const chosen = pick(kin)
      return { kin: chosen.id, patron: chosen.kinOf! }
    },
    (s) => listWithin(s, 7),
  ),
  options: [
    {
      id: 'promise',
      label: 'Give your word',
      effects: fx(warm('patron'), (s, slots) => [flag(promiseKey(slots.kin), s.nextList.number)]),
      result:
        'You write the one word. {patron} replies that it was no more than was expected of you, and tells half London that the thing is settled.',
    },
    {
      id: 'consider',
      label: 'Promise only to consider it',
      effects: [loyalty('kin', -1)],
      result: 
        '{patron} has been promised consideration by ministers and knows precisely what it weighs. So, it appears, does {kin}, who has the news from home by the next post.',
    },
    {
      id: 'merit',
      label: 'Say that merit will decide',
      effects: [tier('patron', -1), renown(1)],
      result:
        'You reply that the covert sends up its best officer and no other. It is much admired in the mess. {patron} admires it less.',
    },
  ],
}

const insurance: EventTemplate = {
  id: 'matter-of-insurance',
  once: true,
  category: 'favour',
  title: 'A Matter of Insurance',
  body:
    '{harcourt}’s brig Prudence is overdue from Jamaica, and the underwriters will not pay without evidence that she is lost. He asks you to certify that a dragon of yours saw her founder off the Lizard, where no dragon of yours has been this month. The policy, as it happens, is held at {wexford}’s bank.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'harcourt') >= 0,
  cast: () => people('harcourt', 'wexford'),
  options: [
    {
      id: 'sign',
      label: 'Sign the certificate',
      effects: fx(warm('harcourt'), coin(20), tier('wexford', -1)),
      result:
        '{harcourt} is grateful to the extent of twenty guineas and a haunch of venison. The Prudence comes into Falmouth nine days later with a sprung mast, and {wexford}, who has by then paid out, knows whose name is on the paper.',
    },
    {
      id: 'refuse',
      label: 'Refuse to sign',
      effects: [tier('harcourt', -1)],
      result:
        'You tell him that a dragon cannot have seen what it was not there to see. {harcourt} says that he had thought you understood how business was done, and then, recollecting himself, that he meant no offence.',
    },
    {
      id: 'warn',
      label: 'Warn {wexford}',
      effects: [earn('wexford'), tier('harcourt', -2)],
      result:
        '{wexford} thanks you and stops the claim that afternoon. {harcourt} learns why within the day, the City being a small village. He has been snubbed by countesses and borne it, but he was not prepared to be informed upon by a friend.',
    },
  ],
}

const volunteers: EventTemplate = {
  id: 'volunteers',
  once: true,
  category: 'favour',
  title: 'Volunteers Wanted',
  body:
    '{cray} wants an aviator lent to the inshore squadron for a cutting-out at Dieppe, to read the dragons’ signals from an open boat. It is the kind of service that gets a young officer talked of, or shot. {officer} has heard of it, and is standing rather straight.',
  ...staged(
    (s, pick) => (freeHands(s).length ? { ...people('cray'), officer: pick(freeHands(s)).id } : null),
    (s) => tierOf(s, 'cray') >= -1 && s.dragons.length > 0,
  ),
  options: [
    {
      id: 'send',
      label: 'Send {officer}',
      effects: [record('officer', 2, 'Lent to the squadron for the cutting-out at Dieppe'), renown(-2)],
      result:
        '{officer} comes back with a cut over one eye and the written thanks of a post-captain. The covert flew short-handed for a fortnight and missed a patrol, which is the part the Admiralty wrote down against you.',
    },
    {
      id: 'spare',
      label: 'Say you can spare nobody',
      effects: [tier('cray', -1)],
      result: 
        '{cray} notes that the Corps is, as usual, too busy to fight, and adds your name to a list he keeps. {officer} takes the notice down from the mess door and folds it away.',
    },
    {
      id: 'yourself',
      label: 'Go in the boat yourself',
      effects: fx(warm('cray'), loyalty('officer', -1)),
      result:
        'You spend a wet night off Dieppe reading lanterns, and {cray} allows that there is one aviator who does not send a subordinate where there is shooting. {officer} had wanted that boat, and knows why it was not given.',
    },
  ],
}

const pineapple: EventTemplate = {
  id: 'pineapple',
  once: true,
  category: 'favour',
  title: 'A Pineapple for {ashcombe}',
  body:
    '{ashcombe} dines a royal duke on Thursday, and her pinery has failed her. The only ripe pineapples within a day’s flight are in the hothouses of {harcourt}, whom she does not receive. She wonders whether a dragon might happen to be passing.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'ashcombe') >= 0,
  cast: () => people('ashcombe', 'harcourt'),
  options: [
    {
      id: 'fetch',
      label: 'Fetch one quietly',
      needs: { freeDragon: true },
      effects: fx(warm('ashcombe'), renown(-1)),
      result:
        'A Corps dragon crosses two counties with a pineapple in a hatbox. {ashcombe} is saved. The clubs have named your covert the Fruit Post, and it will be a month before they tire of it.',
    },
    {
      id: 'compliments',
      label: 'Let {harcourt} send it himself',
      effects: fx(warm('harcourt'), tier('ashcombe', -1)),
      result: 
        'He sends six, in a basket, with his card on top. {ashcombe} must now either return them or acknowledge him, and has not been so angry since the Stubbs. {harcourt} calls it the handsomest turn anybody has done him this year.',
    },
    {
      id: 'buy',
      label: 'Buy one in Covent Garden',
      needs: { coin: 10 },
      effects: fx(coin(-10), warm('ashcombe')),
      result:
        'It costs ten guineas and is not quite ripe, but it is a pineapple and it owes nothing to anybody. {ashcombe} never asks where it came from.',
    },
  ],
}

const loanToTheNorth: EventTemplate = {
  id: 'loan-to-the-north',
  once: true,
  category: 'favour',
  title: 'A Loan to the North',
  body:
    '{pike} has lost his signal-officer to a broken leg, and writes in three lines to ask the loan of {officer} for a fortnight. He does not say please. It is understood that from him the letter itself is the courtesy.',
  ...staged(
    (s, pick) => (juniors(s).length ? { ...people('pike'), officer: pick(juniors(s)).id } : null),
    (s) => tierOf(s, 'pike') >= 0,
  ),
  options: [
    {
      id: 'lend',
      label: 'Lend {officer} freely',
      effects: fx(warm('pike'), record('officer', 1, 'Served a fortnight with the Northern Wing'), renown(-1)),
      result:
        '{officer} comes back sunburnt, silent and extremely good at signals. {pike} sends one line of thanks. Your own covert flew a hand short for the fortnight, and looked it.',
    },
    {
      id: 'bargain',
      label: 'Lend, and name a fee',
      effects: [coin(10), record('officer', 1, 'Served a fortnight with the Northern Wing'), tier('pike', -1)],
      result:
        'He pays ten guineas without comment, and {officer} comes back much improved. He also makes it clear, by saying nothing further, that he had taken you for someone who did not keep a ledger.',
    },
    {
      id: 'refuse',
      label: 'Say you cannot spare a hand',
      effects: [],
      result:
        '{pike} borrows a signal-officer from Scotland and does not mention the matter again, which is only what he would have done in any case.',
    },
  ],
}

const figures: EventTemplate = {
  id: 'figures-for-a-speech',
  once: true,
  category: 'favour',
  title: 'Figures for a Speech',
  body:
    '{barham} means to attack the Admiralty over the coast defences, and wants figures: how many French dragons, how few of ours, how often your patrols have flown unsupported. They are figures that {cray} would much prefer to keep in a drawer.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'barham') >= 0,
  cast: () => people('barham', 'cray'),
  options: [
    {
      id: 'give',
      label: 'Give him the figures',
      effects: fx(warm('barham'), tier('cray', -1)),
      result:
        '{barham} reads your figures to a full House, and very well they sound. {cray} knows of only one covert that keeps its logs so exactly, and has asked for yours to be sent up.',
    },
    {
      id: 'blunt',
      label: 'Give him figures with the sting drawn',
      effects: [renown(-1)],
      result: 
        'The speech is all thunder and no lightning, and falls flat. Neither man can say that you refused him. The clubs, which can count, put the failure down to the aviator who supplied the arithmetic.',
    },
    {
      id: 'inform',
      label: 'Take the request to {cray}',
      effects: [earn('cray'), tier('barham', -2)],
      result:
        '{cray} has an answer ready before the speech is made, and the attack is laughed out of the House. {barham} is not long in finding out who armed the Admiralty, and he does not forgive being made ridiculous by his own aviator.',
    },
  ],
}

const earlyNews: EventTemplate = {
  id: 'early-intelligence',
  once: true,
  category: 'favour',
  title: 'Early Intelligence',
  body:
    'Your patrols see the Baltic convoy off the Naze a full day before the City hears of it. {wexford} observes, over tea, that a day is a long time in the funds, and that she has always been generous to people who remember to write.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'wexford') >= 0 && tierOf(s, 'wetherby') < 2,
  cast: () => people('wexford', 'wetherby'),
  options: [
    {
      id: 'write',
      label: 'Write to her first',
      effects: fx(warm('wexford'), coin(15), tier('wetherby', -1)),
      result:
        '{wexford} buys before noon and sells on Thursday, and fifteen guineas come to you described as a commission. {wetherby} cannot prove how the City knew, but he has made a list of who could have told it, and it is a short list.',
    },
    {
      id: 'gazette',
      label: 'Write when the Gazette does',
      effects: [],
      result:
        '{wexford} receives your news along with everybody else’s, and thanks you for the thought.',
    },
    {
      id: 'minute',
      label: 'Minute the suggestion to {wetherby}',
      effects: fx(warm('wetherby'), tier('wexford', -1)),
      result:
        '{wetherby} commends your sense of what is regular. {wexford} learns that her tea-table has been made the subject of an Admiralty minute, and is not flattered.',
    },
  ],
}

const auntsAnxiety: EventTemplate = {
  id: 'aunts-anxiety',
  once: true,
  category: 'favour',
  title: 'An Aunt’s Anxiety',
  body:
    '{ashcombe} has been reading the casualty returns, which she ought never to have been shown. She asks, as a favour to an old woman, that {harriet} be kept from anything where there is shooting. {harriet} has not been consulted, and would have views.',
  when: (s) =>
    hands(s).some((o) => o.id === 'harriet') && tierOf(s, 'ashcombe') >= -1 && tierOf(s, 'ashcombe') < 2 && !s.flags[SAFE],
  cast: () => people('ashcombe', 'harriet'),
  options: [
    {
      id: 'promise',
      label: 'Promise to keep her safe',
      effects: fx(warm('ashcombe'), loyalty('harriet', -1), () => [flag(SAFE, 1)]),
      result: 
        'You give your word, and {harriet} learns of it within the day, there being no secrets in a covert. She asks, very politely, whether she is also to be issued with a parasol. {ashcombe} has your promise in writing, and friends at the Admiralty who read the order-books.',
    },
    {
      id: 'chance',
      label: 'Say she must take her chance',
      effects: [tier('ashcombe', -1), loyalty('harriet', 1)],
      result: 
        'You write that {harriet} is a King’s officer and goes where the service sends her. {harriet} hears of the letter and is seen to walk taller. Her aunt does not reply.',
    },
    {
      id: 'herself',
      label: 'Let {harriet} answer her aunt',
      effects: [],
      result:
        '{harriet} writes four pages to Berkeley Square. Nobody is shown the reply, but she is thoughtful at dinner, and you are left exactly where you stood with both of them.',
    },
  ],
}

const despatchWording: EventTemplate = {
  id: 'despatch-wording',
  once: true,
  category: 'favour',
  title: 'The Wording of a Despatch',
  body:
    'Your despatch on last week’s patrol must name the officer who first sighted the privateer. It was {other}. {barham} has written to say how gratified the family would be to see {edmund} mentioned, and that he looks forward to reading it.',
  ...staged((s, pick) => {
    const others = freeHands(s).filter((o) => o.id !== 'edmund')
    if (!hands(s).some((o) => o.id === 'edmund') || !others.length || tierOf(s, 'barham') < -1) return null
    return { ...people('barham', 'edmund'), other: pick(others).id }
  }),
  options: [
    {
      id: 'edmund',
      label: 'Name {edmund}',
      effects: fx(record('edmund', 1, 'Mentioned in despatches'), warm('barham'), loyalty('other', -1)),
      result:
        '{edmund} is in the Gazette, and has the grace to look uncomfortable about it. {barham} orders twelve copies. {other} reads one of them, folds it very small, and puts it in the stove.',
    },
    {
      id: 'other',
      label: 'Name {other}',
      effects: [record('other', 1, 'Mentioned in despatches'), tier('barham', -1)],
      result:
        '{other} is in the Gazette, and deserves to be. {barham} reads the despatch through twice, looking for his nephew, and then writes to ask whether a page has been lost in the post.',
    },
    {
      id: 'nobody',
      label: 'Name nobody',
      effects: [renown(-1)],
      result: 
        'The despatch records that ‘a privateer was sighted’, as though by the covert at large. The Admiralty likes a name to remember, and marks it down as the work of a commander with nobody worth mentioning.',
    },
  ],
}

const circular: EventTemplate = {
  id: 'admirals-circular',
  category: 'favour',
  title: 'The Admiral’s Circular',
  once: true,
  body:
    '{cray} has had enough of Corps dragons fetching and carrying for people with titles. A pledge is going round for commanders to sign: no private errands, for anyone, on any pretext. He will be reading the names.',
  when: (s) => s.dragons.length > 0,
  cast: () => people('cray'),
  options: [
    {
      id: 'sign',
      label: 'Sign the pledge',
      effects: fx(warm('cray'), (s) => [flag('pledge', s.turn)]),
      result:
        'Your name goes on the paper, third from the top, and {cray} is seen to nod over it. It occurs to you on the way home that several of your friends have errands in mind, and that he will hear of the first one you fly.',
    },
    {
      id: 'decline',
      label: 'Return it unsigned',
      effects: [tier('cray', -1)],
      result:
        'You send it back blank, with a civil note on the usefulness of friends. {cray} files the note where he keeps his opinion of the Corps.',
    },
  ],
}

const faneInAFix: EventTemplate = {
  id: 'fane-in-a-fix',
  once: true,
  category: 'favour',
  title: 'Captain Fane in a Fix',
  body:
    '{fane}’s courier has gone lame, and his quarterly report must be at the Admiralty by noon or it will be remarked upon. He asks the loan of your dragon for the morning as one asks for a light, and adds, quite humbly for him, that he would not forget it.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'fane') >= -1,
  cast: () => people('fane', 'pike'),
  options: [
    {
      id: 'lend',
      label: 'Lend the dragon',
      needs: { freeDragon: true },
      effects: fx(warm('fane'), tier('pike', -1, true)),
      result:
        'The report is in by eleven, and {fane} tells everyone that you are the best of neighbours. {pike} hears that your covert is running errands for Kent, and draws his own conclusion.',
    },
    {
      id: 'regret',
      label: 'Regret that the dragon is wanted',
      effects: [tier('fane', -1)],
      result:
        'The report is late, and it is remarked upon. {fane} has told the Admiralty that he applied to a brother officer for help and was refused.',
    },
    {
      id: 'expose',
      label: 'Lend it, and see that it is known',
      needs: { freeDragon: true },
      effects: [renown(2), tier('fane', -2)],
      result: 
        'The report arrives on time with your dragon’s name in the gate-book, and you see to it that the gate-book is read aloud. {fane} is saved and made a show of in the same morning. A plain refusal he might have forgiven.',
    },
  ],
}

const annuity: EventTemplate = {
  id: 'annuity',
  once: true,
  category: 'favour',
  title: '{harcourt}’s Annuity',
  weight: 2,
  body:
    '{harcourt} proposes to settle fifty guineas a year on the covert, paid by the half-year, for the honour of the connexion. He would like a small brass plate on the harness to say so. Nothing so handsome, he feels, has been done for the Corps by anybody in Berkeley Square.',
  when: (s) => tierOf(s, 'harcourt') >= 2 && s.dragons.length > 0,
  cast: () => people('harcourt', 'cray'),
  options: [
    {
      id: 'plate',
      label: 'Accept, plate and all',
      effects: [coin(25), tier('cray', -1)],
      result:
        'The first twenty-five guineas arrive with the plate, which is not small. {cray} sees it at a review and asks which of you belongs to the sugar trade, the dragon or yourself.',
    },
    {
      id: 'quietly',
      label: 'Take a gift, and refuse the plate',
      effects: [coin(10)],
      result: 
        '{harcourt} sends ten guineas for the mess, and puts the plate, already engraved, in a drawer against a better day.',
    },
    {
      id: 'decline',
      label: 'Decline, and ask for his voice instead',
      effects: (s) => (listAhead(s) ? [edge(1)] : [renown(1)]),
      result:
        'You say that the covert needs friends at the Admiralty more than it needs brass. {harcourt} has a director of the East India Company to dinner, and your covert is praised over the turtle.',
    },
  ],
}

export const FAVOURS: EventTemplate[] = [
  promisingBoy,
  privatePacket,
  loan,
  lordshipsShare,
  wordAboutKin,
  insurance,
  volunteers,
  pineapple,
  loanToTheNorth,
  figures,
  earlyNews,
  auntsAnxiety,
  despatchWording,
  circular,
  faneInAFix,
  annuity,
]
