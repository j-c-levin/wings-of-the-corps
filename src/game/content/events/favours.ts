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
  sound,
  staged,
  slight,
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
        `${BARNABY} arrives with three trunks, a fowling-piece and a pointer bitch, and {harcourt} wrings your hand. {officer}, who has waited years for a word from anybody’s uncle, is told to show the boy his hammock, and does it without a word. The mess draws its own conclusion about what counts in this covert.`,
    },
    {
      id: 'premium',
      label: 'Take him, and name a premium',
      effects: fx(barnaby, coin(20), loyalty('officer', -1), (s) => [flag('barnaby', s.turn)]),
      result: 
        'You observe that an ensign’s berth costs the covert money, and {harcourt}, who respects a bargain, pays twenty guineas down and considers the account settled. The boy arrives with three trunks and a pointer bitch, and {officer} is told off to carry the trunks, and carries them like a grievance.',
    },
    {
      id: 'decline',
      label: 'Decline the honour',
      effects: [slight('harcourt', -1, 'you declined to take his boy')],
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
    '{wetherby}, who has never in his life sent a letter by any channel but the proper one, asks whether a dragon of yours might carry a small packet to a lady in Bath. It is not Admiralty business. He would be obliged if it did not become so.',
  ...staged(
    (s, pick) => (hands(s).length ? { ...people('wetherby', 'cray'), officer: pick(hands(s)).id } : null),
    (s) => s.dragons.length > 0 && tierOf(s, 'wetherby') >= 0,
  ),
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
      id: 'officer',
      label: 'Send {officer} with it by the mail',
      effects: [loyalty('officer', -1)],
      result:
        'You will neither fly it nor refuse it, so {officer} goes to Bath on the outside of the mail-coach with another man’s letter in a coat pocket. {wetherby} is relieved and faintly disappointed, like a man talked out of a duel. {officer} comes back with a cold, and asks in the mess whether the covert’s officers are now to be had as footmen.',
    },
    {
      id: 'regulation',
      label: 'Remind him of the regulation',
      effects: [slight('wetherby', -1, 'you read him the regulations')],
      result:
        'You quote {wetherby} his own circular on private correspondence. He agrees with every word of it, coldly, and the packet goes by the mail. He does not ask a favour of the same person twice.',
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
      label: 'Send him twenty guineas',
      needs: { coin: 20 },
      effects: fx(coin(-20), warm('barham')),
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
      effects: [slight('barham', -1, 'you kept his share of the money')],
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
    (s) => listWithin(s, 5),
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
        '{patron} has been promised consideration by ministers and knows precisely what it weighs. So, it appears, does {kin}, who has the news from home by the next post, and now knows what the commander’s good opinion comes to.',
    },
    {
      id: 'merit',
      label: 'Say that merit will decide',
      effects: [slight('patron', -1, 'you would promise nothing for {kin}'), renown(1)],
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
  when: (s) => s.dragons.length > 0 && tierOf(s, 'harcourt') >= 0 && tierOf(s, 'wexford') < 3,
  cast: () => people('harcourt', 'wexford'),
  options: [
    {
      id: 'sign',
      label: 'Sign the certificate',
      effects: fx(warm('harcourt'), coin(20), slight('wexford', -1, 'you signed {harcourt}’s false certificate against her bank')),
      result:
        '{harcourt} is grateful to the extent of twenty guineas and a haunch of venison. The Prudence comes into Falmouth nine days later with a sprung mast, and {wexford}, who has by then paid out, knows whose name is on the paper.',
    },
    {
      id: 'refuse',
      label: 'Refuse to sign',
      effects: [slight('harcourt', -1, 'you would not sign his certificate')],
      result:
        'You tell him that a dragon cannot have seen what it was not there to see. {harcourt} says that he had thought you understood how business was done, and then, recollecting himself, that he meant no offence.',
    },
    {
      id: 'warn',
      label: 'Warn {wexford}',
      effects: [earn('wexford'), slight('harcourt', -2, 'you warned {wexford} about his certificate')],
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
      needs: { renown: 2 },
      effects: [record('officer', 2, 'Lent to the squadron for the cutting-out at Dieppe'), renown(-2)],
      result:
        '{officer} comes back with a cut over one eye and the written thanks of a post-captain. The covert flew short-handed meanwhile and missed a patrol, which is the part the Admiralty wrote down against you.',
    },
    {
      id: 'spare',
      label: 'Say you can spare nobody',
      effects: [slight('cray', -1, 'you could spare him nobody')],
      result: 
        '{cray} notes that the Corps is, as usual, too busy to fight, and adds your name to a list he keeps. {officer} takes the notice down from the mess door and folds it away.',
    },
    {
      id: 'yourself',
      label: 'Go in the boat yourself',
      effects: fx(warm('cray'), loyalty('officer', -1)),
      result:
        'You spend a wet night off Dieppe reading lanterns, and {cray} allows that there is one aviator who does not send a subordinate where there is shooting. {officer} had wanted that boat, and tells the mess that there is no making a name under a commander who keeps the chances.',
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
      label: 'Fetch one by dragon, openly',
      needs: { renown: 2, freeDragon: true },
      effects: fx(warm('ashcombe'), renown(-2)),
      result:
        'A Corps dragon crosses two counties with a pineapple in a hatbox, bought and paid for at the hothouse door. {ashcombe} is saved. The clubs have named your covert the Fruit Post, and the Admiralty has heard the name.',
    },
    {
      id: 'beg',
      label: 'Beg one of {harcourt} in your own name',
      effects: fx(warm('ashcombe'), slight('harcourt', -1, 'you begged a pineapple of him for someone else')),
      result:
        'You ask {harcourt} for a pineapple as a kindness to yourself, and he sends his best by a groom. It is the centre of {ashcombe}’s table, and the duke admires it. {harcourt} learns afterwards whose table that was, and that his name was nowhere near it. He had supposed the two of you were friends.',
    },
    {
      id: 'compliments',
      label: 'Let {harcourt} send it himself',
      effects: fx(warm('harcourt'), slight('ashcombe', -1, 'you let another send her pineapple')),
      result:
        'He sends six, in a basket, with his card on top. {ashcombe} must now either return them or acknowledge him, and has not been so angry since the Stubbs. {harcourt} calls it the handsomest turn anybody has done him this year.',
    },
  ],
}

const loanToTheNorth: EventTemplate = {
  id: 'loan-to-the-north',
  once: true,
  category: 'favour',
  title: 'A Loan to the North',
  body:
    '{pike} has lost his signal-officer to a broken leg, and writes in three lines to ask the loan of {officer} to see his wing through a review. He does not say please. It is understood that from him the letter itself is the courtesy.',
  ...staged(
    (s, pick) => (juniors(s).length ? { ...people('pike'), officer: pick(juniors(s)).id } : null),
    (s) => tierOf(s, 'pike') >= 0,
  ),
  options: [
    {
      id: 'lend',
      label: 'Lend {officer} freely',
      needs: { renown: 1 },
      effects: fx(warm('pike'), record('officer', 1, 'Served with the Northern Wing'), renown(-1)),
      result:
        '{officer} comes back sunburnt, silent and extremely good at signals. {pike} sends one line of thanks. Your own covert flew a hand short meanwhile, and looked it.',
    },
    {
      id: 'bargain',
      label: 'Lend, and name a fee',
      effects: [
        coin(10),
        record('officer', 1, 'Served with the Northern Wing'),
        slight('pike', -1, 'you charged him a fee for a loan of hands'),
        loyalty('officer', -1),
      ],
      result:
        '{pike} pays ten guineas without comment, and makes it clear by saying nothing further that he had taken you for someone who did not keep a ledger. {officer} comes back much improved, and aware of having been let out at so much the head, like a post-horse.',
    },
    {
      id: 'refuse',
      label: 'Say you cannot spare a hand',
      effects: [slight('pike', -1, 'you would not lend him a hand')],
      result:
        '{pike} borrows a signal-officer from Scotland and does not mention the matter again. He does not mention anything else to you either, and from that quarter silence is a judgment.',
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
      effects: fx(warm('barham'), slight('cray', -1, 'you gave {barham} the patrol figures')),
      result:
        '{barham} reads your figures to a full House, and very well they sound. {cray} knows of only one covert that keeps its logs so exactly, and has asked for yours to be sent up.',
    },
    {
      id: 'blunt',
      label: 'Give him figures with the sting drawn',
      effects: [slight('barham', -1, 'you sent him into the House with a blunted sword')],
      result:
        'The speech is all thunder and no lightning, and falls flat. {cray} never learns how near it came. {barham} can count as well as any man, and knows which of his friends sent him into the House with a blunted sword.',
    },
    {
      id: 'inform',
      label: 'Take the request to {cray}',
      effects: [earn('cray'), slight('barham', -2, 'you took his request to {cray}')],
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
      effects: fx(warm('wexford'), coin(15), slight('wetherby', -1, 'you sent {wexford} the convoy news before the Gazette had it')),
      result:
        '{wexford} buys before noon and sells on Thursday, and fifteen guineas come to you described as a commission. {wetherby} cannot prove how the City knew, but he has made a list of who could have told it, and it is a short list.',
    },
    {
      id: 'gazette',
      label: 'Write when the Gazette does',
      effects: [slight('wexford', -1, 'you sent her the convoy news with the Gazette')],
      result:
        '{wexford} receives your news along with everybody else’s, and thanks you for the thought. She has always known her friends by the hour at which they write, she adds, and now she knows it of you.',
    },
    {
      id: 'minute',
      label: 'Minute the suggestion to {wetherby}',
      effects: fx(warm('wetherby'), slight('wexford', -2, 'you minuted her suggestion to {wetherby}')),
      result:
        '{wetherby} commends your sense of what is regular. {wexford} learns that her tea-table has been made the subject of an Admiralty minute, and that the informant drank her tea. She closes her door to you as she would close an account.',
    },
  ],
}

const auntsAnxiety: EventTemplate = {
  id: 'aunts-anxiety',
  once: true,
  category: 'favour',
  title: 'An Aunt’s Anxiety',
  body:
    '{ashcombe} has been reading the casualty returns, which she ought never to have been shown. She asks, as a favour to an old woman, that {harriet} be kept from anything where there is shooting. {harriet} has not been consulted, and would have views. One of them must be disappointed.',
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
      effects: [slight('ashcombe', -1, 'you told her that her niece must take her chance'), loyalty('harriet', 1)],
      result: 
        'You write that {harriet} is a King’s officer and goes where the service sends her. {harriet} hears of the letter and is seen to walk taller. {ashcombe} does not reply, which from her is a reply.',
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
        '{edmund} is in the Gazette, and has the grace to look uncomfortable about it. {barham} orders twelve copies. {other} reads one of them, puts it in the stove, and has not volunteered a sighting since.',
    },
    {
      id: 'other',
      label: 'Name {other}',
      effects: [record('other', 1, 'Mentioned in despatches'), slight('barham', -1, 'you gave the despatch to another officer')],
      result:
        '{other} is in the Gazette, and deserves to be. {barham} reads the despatch through twice, looking for his nephew, and then writes to ask whether a page has been lost in the post.',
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
      effects: [slight('cray', -1, 'you returned his circular unsigned')],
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
  when: (s) => sound(s).length > 0 && tierOf(s, 'fane') >= -1,
  cast: () => people('fane', 'pike'),
  options: [
    {
      id: 'lend',
      label: 'Lend the dragon',
      needs: { freeDragon: true },
      effects: fx(warm('fane'), slight('pike', -1, 'you ran errands for Kent', true)),
      result:
        'The report is in by eleven, and {fane} tells everyone that you are the best of neighbours. {pike} hears that your covert is running errands for Kent, and draws his own conclusion.',
    },
    {
      id: 'regret',
      label: 'Regret that the dragon is wanted',
      effects: [slight('fane', -1, 'you would not lend him a dragon for a morning')],
      result:
        'The report is late, and it is remarked upon. {fane} has told the Admiralty that he applied to a brother officer for help and was refused.',
    },
    {
      id: 'expose',
      label: 'Lend it, and see that it is known',
      needs: { freeDragon: true },
      effects: [renown(2), slight('fane', -2, 'you saved him and made a show of him in the same morning')],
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
      effects: [coin(25), slight('cray', -1, 'you put a patron’s brass plate on a King’s harness')],
      result:
        'The first twenty-five guineas arrive with the plate, which is not small. {cray} sees it at a review and asks which of you belongs to the sugar trade, the dragon or yourself.',
    },
    {
      id: 'quietly',
      label: 'Take a gift, and refuse the plate',
      effects: [coin(10)],
      result: 
        '{harcourt} sends ten guineas for the mess, and puts the plate, already engraved, in a drawer against a better day. He is a little hurt, and too good-natured to say so.',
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

const barhamHissed: EventTemplate = {
  id: 'barham-hissed',
  once: true,
  category: 'favour',
  title: 'His Lordship Is Hissed',
  body:
    '{barham} voted against the Prince’s establishment, and has been hissed at the opera for it and cut at two clubs. He means to walk into the Admiralty levee on Thursday as though nothing had happened, and asks you to walk in beside him, in uniform. {cray} will be receiving at the door.',
  when: (s) => tierOf(s, 'barham') === 2 && s.dragons.length > 0,
  cast: () => people('barham', 'cray'),
  options: [
    {
      id: 'beside',
      label: 'Walk in beside him',
      effects: [earn('barham'), renown(-2), slight('cray', -1, 'you walked in beside Barham when the House hissed him')],
      result:
        'You go up the stairs at {barham}’s elbow through a silence that could be cut for harness-leather. {cray} bows to neither of you, and the newspapers have you down as his lordship’s aviator. {barham} says nothing at all until the carriage, and then says that he will remember it as long as he lives.',
    },
    {
      id: 'regret',
      label: 'Find that duty keeps you at the covert',
      effects: [slight('barham', -1, 'you found yourself busy when the House hissed him')],
      result:
        '{barham} walks in alone, and is seen to. He does not reproach you. He remarks only, to someone who is sure to repeat it, that he now knows the exact size of your friendship, and that it is a fair-weather size.',
    },
  ],
}

const verdun: EventTemplate = {
  id: 'grandson-at-verdun',
  once: true,
  category: 'favour',
  title: 'A Grandson at Verdun',
  body:
    '{ashcombe} has a grandson, a midshipman of sixteen, who is a prisoner at Verdun and has a chance of reaching the coast. She asks, with no violet ink at all, that a dragon of yours wait for him on a certain beach on a certain night. It is no order of the Admiralty’s, and {wetherby} could be told nothing.',
  when: (s) => tierOf(s, 'ashcombe') === 2 && sound(s).length > 0,
  cast: () => people('ashcombe', 'wetherby'),
  options: [
    {
      id: 'fly',
      label: 'Send the dragon',
      needs: { freeDragon: true },
      effects: [earn('ashcombe'), slight('wetherby', -1, 'you sent a dragon to France without a word to him'), renown(-2)],
      result:
        'A dragon of yours is out two nights without orders and comes home with a thin boy asleep in the harness. {wetherby} cannot find the flight in any book, and has stopped looking in a marked manner; the Admiralty logs a patrol unflown. {ashcombe} does not write. She comes down to the covert herself, in the rain, and says that her house is yours.',
    },
    {
      id: 'refuse',
      label: 'Say that it cannot be done',
      effects: [slight('ashcombe', -1, 'you would not send a dragon for her grandson')],
      result:
        'You write that the Corps cannot fly private errands into France, which is true. {ashcombe} replies in two lines that she quite understands. The boy is retaken on the road to the coast, and she understands that too.',
    },
  ],
}

const christening: EventTemplate = {
  id: 'godfather-wanted',
  once: true,
  category: 'favour',
  title: 'A Godfather Wanted',
  body:
    '{harcourt} has an heir at last, and wishes the child to have what he never had: a godfather in the King’s coat. He asks you to stand at the font at St George’s, before the newspapers. {ashcombe} has already said what she thinks of officers who lend their uniforms to sugar.',
  when: (s) => tierOf(s, 'harcourt') === 2 && s.dragons.length > 0,
  cast: () => people('harcourt', 'ashcombe', 'cray'),
  options: [
    {
      id: 'stand',
      label: 'Stand godfather',
      effects: [earn('harcourt'), slight('ashcombe', -1, 'you stood godfather to a Harcourt'), slight('cray', -1, 'you stood godfather to a Harcourt')],
      result:
        'You hold the child, who is sick on the King’s coat, and {harcourt} weeps without concealment. {ashcombe} strikes you from her visiting-list the same afternoon, and {cray} asks whether the Corps now hires out for christenings. {harcourt} tells the whole City that he has one friend in the service who is not ashamed of him.',
    },
    {
      id: 'decline',
      label: 'Send a silver cup and your regrets',
      effects: [slight('harcourt', -1, 'you sent a silver cup in place of yourself')],
      result:
        'The cup is handsome and the note is civil. {harcourt} puts both on the sideboard where he can see them, and says to his wife that he had thought you a different sort of man. A lieutenant of the Navy stands at the font instead.',
    },
  ],
}

const witnessBox: EventTemplate = {
  id: 'witness-box',
  once: true,
  category: 'favour',
  title: 'The Witness-Box',
  body:
    '{wexford} has lost patience at last and is suing {fane} on his notes of hand. His counsel will call him a poor officer, hardly used; she wants a brother commander to swear to the gilt harness, the claret and the three hunters. No aviator has given evidence against another in living memory, and the whole Corps will read the report.',
  when: (s) => tierOf(s, 'wexford') === 2 && s.dragons.length > 0,
  cast: () => people('wexford', 'fane'),
  options: [
    {
      id: 'swear',
      label: 'Go into the witness-box',
      effects: [earn('wexford'), slight('fane', -2, 'you went into the witness-box against him'), renown(-2)],
      result:
        'You swear to the harness, the claret and the hunters, and judgment is given against {fane}. He looks at you across the court for some time, like a man committing a face to memory. The Corps does not care for an officer who informs upon another, and says so; {wexford} says only that she does not forget who stood up when it cost something.',
    },
    {
      id: 'decline',
      label: 'Decline to appear against him',
      effects: [slight('wexford', -1, 'you would not speak against Fane for her')],
      result:
        'You write that you cannot. {wexford} loses nothing by it but time, and wins her case a term later on other evidence. She had asked you for one plain thing, she observes, and plain dealing is all that she has ever asked of anybody.',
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
  barhamHissed,
  verdun,
  christening,
  witnessBox,
]
