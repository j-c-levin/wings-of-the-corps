import type { EventTemplate } from '../../types'
import {
  coin,
  edge,
  freeHands,
  fx,
  earn,
  hands,
  listAhead,
  listWithin,
  loyalty,
  people,
  queue,
  record,
  renown,
  sound,
  staged,
  tier,
  tierOf,
  warm,
} from './helpers'

const twoCards: EventTemplate = {
  id: 'two-cards',
  once: true,
  category: 'society',
  title: 'Two Cards on the Mantel',
  body:
    '{barham} dines the Board of Ordnance on Thursday and wants an aviator at the table to point at. {ashcombe} holds a rout the same evening and has written, in violet ink, that she will be desolate without you. The two have not spoken since she outbid him for a Stubbs in ’98.',
  when: (s) => tierOf(s, 'barham') >= -1 && tierOf(s, 'ashcombe') >= -1,
  cast: () => people('barham', 'ashcombe'),
  options: [
    {
      id: 'barham',
      label: 'Dine with {barham}',
      effects: fx(warm('barham'), tier('ashcombe', -1)),
      result:
        'You are pointed at four times and asked twice whether dragons can be taught to vote. {barham} is satisfied. {ashcombe}’s footman, who was sent out to count the carriages in the square, has reported yours absent.',
    },
    {
      id: 'ashcombe',
      label: 'Go to {ashcombe}’s rout',
      effects: fx(warm('ashcombe'), tier('barham', -1)),
      result:
        '{ashcombe} presents you to a duchess as ‘my aviator’, which is understood to be a promotion. {barham} dined beside an empty chair and has mentioned it at two clubs.',
    },
    {
      id: 'neither',
      label: 'Plead duty to both',
      effects: [renown(1), queue('host-remembers', 3)],
      result:
        'You fly the evening patrol, which is at least honest work, and both your notes are received with civility. {ashcombe}’s reply is much the more civil of the two, which is a bad sign.',
    },
  ],
}

const launching: EventTemplate = {
  id: 'launching',
  once: true,
  category: 'society',
  title: 'The Launching of the Amelia',
  body:
    '{harcourt} is launching a new West Indiaman at Deptford and wishes a dragon to circle overhead while the bottle is broken, for the look of the thing. {ashcombe} has let it be known that persons seen at a sugar-merchant’s entertainments need not trouble to be seen at hers.',
  when: (s) => tierOf(s, 'harcourt') >= -1 && s.dragons.length > 0,
  cast: () => people('harcourt', 'ashcombe'),
  options: [
    {
      id: 'attend',
      label: 'Circle over the launching',
      needs: { freeDragon: true },
      effects: fx(warm('harcourt'), coin(10), tier('ashcombe', -1)),
      result:
        '{harcourt} presses ten guineas on you ‘for the beast’s dinner’ and has the newspapers told that the Corps attended. {ashcombe} takes in three newspapers.',
    },
    {
      id: 'decline',
      label: 'Send your regrets',
      effects: [tier('harcourt', -1)],
      result:
        'The Amelia goes down the ways under an empty sky. {harcourt} tells his guests that the Corps is stretched very thin this season, and does not believe a word of it.',
    },
    {
      id: 'introduce',
      label: 'Ask {ashcombe} to receive him',
      needs: { tierAtLeast: { figure: 'ashcombe', tier: 2 } },
      effects: [tier('harcourt', 2), tier('ashcombe', -1)],
      result:
        'It costs you a good deal of credit in Mayfair, but {harcourt} is given twenty minutes and a cup of tea in Berkeley Square. He comes out a foot taller and tells you, with real feeling, that he will not forget it.',
    },
  ],
}

const inquiry: EventTemplate = {
  id: 'inquiry',
  once: true,
  category: 'society',
  title: 'A Question Before the Board',
  body:
    'A convoy went unescorted off Flamborough Head for six hours, and the Admiralty wishes to know why. {fane} has told the clubs that {pike}’s wing was late. You carried the signals that day, and know that the wing was punctual and the signal was not.',
  when: (s) => s.dragons.length > 0,
  cast: () => people('fane', 'pike', 'cray'),
  options: [
    {
      id: 'pike',
      label: 'Speak for {pike}',
      effects: [earn('pike'), tier('fane', -1)],
      result:
        'You give the board the times, in order, from your own log. {pike} nods to you once on the stairs, and is understood by those who know him to have made a speech. {fane} is less brief about it.',
    },
    {
      id: 'fane',
      label: 'Let {fane}’s account stand',
      effects: fx(warm('fane'), tier('pike', -1)),
      result:
        'The board finds that the Northern Wing was dilatory. {fane} sends you a dozen of claret. {pike}, who knows exactly who carried those signals, sends nothing at all.',
    },
    {
      id: 'forget',
      label: 'Remember nothing useful',
      effects: [renown(-1)],
      result:
        'You tell the board that the weather was thick and your recollection is thicker. Nobody is offended and nobody is deceived, and {cray} is heard to ask whether aviators are issued with memories.',
    },
  ],
}

const oliveBranch: EventTemplate = {
  id: 'olive-branch',
  once: true,
  category: 'society',
  title: 'An Olive Branch from Kent',
  weight: 2,
  body:
    '{fane} finds you on the Admiralty steps, all affability. The list is near, he observes, and it would be a pity if old disagreements were aired before the board. He happens to be embarrassed for twenty guineas owing to {wexford}, and a friend who settled it would find him a changed man.',
  when: (s) => tierOf(s, 'fane') <= -1 && listWithin(s, 6),
  cast: () => people('fane', 'wexford'),
  options: [
    {
      id: 'pay',
      label: 'Settle his note',
      needs: { coin: 20 },
      effects: fx(coin(-20), warm('fane')),
      result: 
        'You pay {wexford}’s clerk and send {fane} the receipt. He thanks you handsomely, and for the present has one grievance the fewer to air before the board.',
    },
    {
      id: 'walk',
      label: 'Wish him good morning',
      effects: [edge(-1)],
      result: 
        'You tell {fane} that you are sorry for his embarrassment, and walk on. He laughs, quite pleasantly, and by the week’s end a story about your candidate’s seat on a dragon has reached two members of the board.',
    },
    {
      id: 'tell',
      label: 'Tell {wexford} what he is selling',
      effects: fx(warm('wexford'), tier('fane', -1)),
      result:
        '{wexford} hears you out and makes a small note in a small book. ‘So he is selling his silence to pay for his coats,’ she says. ‘How enterprising.’ {fane}’s credit in the City is shorter by Friday, and he knows whom to thank.',
    },
    {
      id: 'lean',
      label: 'Have {wexford} speak to him',
      needs: { tierAtLeast: { figure: 'wexford', tier: 2 } },
      effects: fx(warm('fane')),
      result:
        '{wexford} has {fane} to tea and lays three of his notes of hand on the table between the cups. Nothing whatever is said about the list. He is all civility to you afterwards, and a little pale.',
    },
  ],
}

const faneBusy: EventTemplate = {
  id: 'fane-busy',
  category: 'society',
  title: 'Captain Fane Is Busy',
  weight: 2,
  body:
    'You learn at third hand that {fane} has been dining out on your covert: a clearing in a wood, he calls it, and a commander who mistakes luck for merit. The story has reached the Admiralty, where it is thought amusing.',
  when: (s) => tierOf(s, 'fane') <= -2,
  cast: () => people('fane', 'pike'),
  options: [
    {
      id: 'answer',
      label: 'Answer him before the coffee-room',
      effects: [renown(1), tier('fane', -1)],
      result:
        'You ask {fane}, in the hearing of forty officers, which of his own flights he would care to set beside yours. The room enjoys it very much. He does not, and a man of his vanity never forgives a laugh.',
    },
    {
      id: 'claret',
      label: 'Send him a case of claret',
      needs: { coin: 15 },
      effects: fx(coin(-15), warm('fane')),
      result:
        'The claret goes down to Kent with a civil note that mentions nothing. {fane} drinks it, pronounces you less of a boor than he had supposed, and finds another subject for his dinners.',
    },
    {
      id: 'pike',
      label: 'Ask {pike} to have a word',
      needs: { tierAtLeast: { figure: 'pike', tier: 1 } },
      effects: fx(tier('pike', -1), warm('fane')),
      result:
        '{pike} hears you out, says ‘Very well’, and goes. What he says to {fane} is not recorded, but it is brief and it answers. He lets you see that he does not care to be anybody’s second twice.',
    },
  ],
}

const doorAjar: EventTemplate = {
  id: 'door-ajar',
  category: 'society',
  title: 'A Door Left Ajar',
  weight: 2,
  body:
    'It reaches you by a roundabout road that {foe} might yet be brought to think better of you. The road runs through a handsome subscription or a public civility, and the list is not far off.',
  ...staged(
    (s, pick) => {
      const foes = s.figures.filter((f) => f.tier <= -2 && f.id !== 'fane')
      return foes.length ? { foe: pick(foes).id } : null
    },
    (s) => listWithin(s, 8),
  ),
  options: [
    {
      id: 'subscribe',
      label: 'Subscribe where {foe} will see it',
      needs: { coin: 25 },
      effects: fx(coin(-25), warm('foe')),
      result:
        'Twenty-five guineas go to a cause you had not heard of on Monday. {foe} acknowledges it in two lines, which is two more than you have had all year.',
    },
    {
      id: 'apologise',
      label: 'Make a public apology',
      effects: fx(renown(-3), warm('foe')),
      result:
        'You say, where it will be repeated, that you were hasty and {foe} was right. It is repeated everywhere, with improvements. {foe} is seen to be gracious about it.',
    },
    {
      id: 'leave',
      label: 'Leave the door where it is',
      effects: [],
      result:
        'You have your pride and you mean to keep it. {foe} will be at the list, and will not have changed.',
    },
  ],
}

const dragonToTea: EventTemplate = {
  id: 'dragon-to-tea',
  once: true,
  category: 'society',
  title: 'A Dragon to Tea',
  body:
    '{ashcombe} has never met a dragon and feels the want of it. She proposes that {dragon} be brought to her lawn at Richmond on Sunday, where there will be ices, and a number of her friends behind the windows.',
  ...staged(
    (s, pick) => (sound(s).length ? { ...people('ashcombe', 'cray'), dragon: pick(sound(s)).id } : null),
    (s) => tierOf(s, 'ashcombe') >= 0 && tierOf(s, 'ashcombe') < 2,
  ),
  options: [
    {
      id: 'richmond',
      label: 'Bring {dragon} to Richmond',
      effects: fx(warm('ashcombe'), tier('cray', -1)),
      result:
        '{dragon} admires the lake, declines an ice, and asks a marchioness whether her emeralds are real. {ashcombe} has not been so pleased with a guest in years. {cray} reads of it in the Morning Post and wishes to know whether the Corps is now a travelling menagerie.',
    },
    {
      id: 'covert',
      label: 'Invite her to the covert instead',
      needs: { coin: 10 },
      effects: fx(coin(-10), warm('ashcombe')),
      result:
        'A countess is given tea in a clearing, at some expense in china. {dragon} is told to be agreeable and very nearly is. {ashcombe} goes home with mud to the ankle and a story that will last her a year.',
    },
    {
      id: 'decline',
      label: 'Explain that dragons do not pay calls',
      effects: [tier('ashcombe', -1)],
      result: 
        '{ashcombe} writes that she quite understands, in the hand she keeps for tradesmen. {dragon}, when told, wishes to know what an ice is, and why nobody thought to ask the dragon.',
    },
  ],
}

const cardTable: EventTemplate = {
  id: 'card-table',
  once: true,
  category: 'society',
  title: '{wexford}’s Card Table',
  body:
    '{wexford} plays whist on Tuesdays for stakes that would alarm a bishop, and has sent you a card. {fane} is of the party, playing on credit as usual, and you are placed at his table.',
  when: (s) => tierOf(s, 'wexford') >= -1 && tierOf(s, 'wexford') < 2,
  cast: () => people('wexford', 'fane'),
  options: [
    {
      id: 'lose',
      label: 'Play high and lose with grace',
      needs: { coin: 15 },
      effects: fx(coin(-15), warm('wexford')),
      result:
        'You lose fifteen guineas without a murmur and pay before the candles are snuffed. {wexford} likes nothing better than a guest who settles on the night, and tells you so.',
    },
    {
      id: 'win',
      label: 'Take {fane}’s money',
      effects: [coin(10), tier('fane', -1)],
      result:
        '{fane} plays as he flies, for the gallery, and you take ten guineas off him simply by attending to your cards. He pays with a note of hand and a look.',
    },
    {
      id: 'throw',
      label: 'Let {fane} win',
      needs: { coin: 10 },
      effects: fx(coin(-10), warm('fane')),
      result:
        'You lead the wrong suit twice, and {fane} rises a winner for the first time this month. He is in such good humour that he tells a story in which you appear almost to advantage.',
    },
  ],
}

const footOfTheTable: EventTemplate = {
  id: 'foot-of-the-table',
  once: true,
  category: 'society',
  title: 'The Foot of the Table',
  body:
    '{cray} dines the sea-officers at Portsmouth and has placed the aviators below the salt, with {officer} beside you. Over the port he proposes the health of ‘the menagerie, God help us’, and the table looks to see how you will take it.',
  ...staged((s, pick) => (hands(s).length ? { ...people('cray'), officer: pick(hands(s)).id } : null)),
  options: [
    {
      id: 'laugh',
      label: 'Laugh with the table',
      effects: fx(warm('cray'), loyalty('officer', -1)),
      result:
        'You laugh, and {cray} decides that you are a sensible sort of creature for an aviator. {officer} drinks the toast in water and does not speak on the road home.',
    },
    {
      id: 'answer',
      label: 'Answer for the Corps',
      effects: [renown(1), tier('cray', -1)],
      result:
        'You rise and give them the Corps, which was over Brest last week while the Navy was at dinner. There is a silence, and then some stamping from the junior end of the table. {cray} does not stamp.',
    },
    {
      id: 'king',
      label: 'Give the King’s health and sit down',
      effects: [renown(-1)],
      result: 
        'Nobody can object to the King. {cray} looks at you as a man looks at a fish that has declined the hook, and the junior end of the table, which had hoped for better, goes back to its port.',
    },
  ],
}

const vacancy: EventTemplate = {
  id: 'vacancy',
  once: true,
  category: 'society',
  title: 'A Vacancy at Dover',
  body:
    'The post of Agent Victualler at Dover is vacant, and the Admiralty has asked the commanders who must eat his beef for an opinion. {barham} has a man, who is his steward’s brother. {wexford} has a man, who is her cousin and can add.',
  when: (s) => tierOf(s, 'barham') >= -1 && tierOf(s, 'wexford') >= -1,
  cast: () => people('barham', 'wexford'),
  options: [
    {
      id: 'barham',
      label: 'Write for {barham}’s man',
      effects: fx(warm('barham'), tier('wexford', -1)),
      result:
        '{barham}’s man has the post and the covert has his beef, which is no worse than before. {wexford} observes that she had taken you for a person who could count.',
    },
    {
      id: 'wexford',
      label: 'Write for {wexford}’s cousin',
      effects: fx(warm('wexford'), tier('barham', -1)),
      result:
        'The cousin is appointed, and the accounts balance for the first time in living memory. {barham} had as good as promised the place elsewhere, and does not enjoy finding that his word was only a word.',
    },
    {
      id: 'neither',
      label: 'Decline to give an opinion',
      effects: [renown(-1)],
      result: 
        'You write that you are no judge of victuallers. The Admiralty appoints a third man whom nobody wanted, and it is said in Whitehall that the commander at Dover has no opinions worth the asking.',
    },
  ],
}

const clerksWhisper: EventTemplate = {
  id: 'clerks-whisper',
  once: true,
  category: 'society',
  title: 'The Clerk’s Whisper',
  weight: 2,
  body:
    'A junior clerk from {wetherby}’s office falls into step with you in Whitehall. He knows which of the board has not made up his mind about the coming list, and what would make it up for him. Clerks, he remarks, are very ill paid.',
  when: (s) => listWithin(s, 5),
  cast: () => people('wetherby'),
  options: [
    {
      id: 'pay',
      label: 'Pay the clerk',
      needs: { coin: 15 },
      effects: [coin(-15), edge(1)],
      result:
        'Fifteen guineas change pockets under the arch of the Horse Guards. You learn which commissioner likes to hear his own opinions quoted back to him, and you see to it that he hears them.',
    },
    {
      id: 'ask',
      label: 'Ask {wetherby} outright',
      needs: { tierAtLeast: { figure: 'wetherby', tier: 1 } },
      effects: [tier('wetherby', -1), edge(1)],
      result:
        '{wetherby} is pained to be asked, and says so, and tells you. He lets you understand that it is not a question a friend puts twice.',
    },
    {
      id: 'report',
      label: 'Report the clerk',
      effects: fx(warm('wetherby')),
      result:
        '{wetherby} thanks you with real warmth; irregularity in his own office wounds him like a blot on a fair copy. The clerk is sent to count stores at Sheerness, and you go to the list knowing what everybody else knows.',
    },
  ],
}

const chronicle: EventTemplate = {
  id: 'chronicle',
  once: true,
  category: 'society',
  title: 'A Paragraph in the Chronicle',
  body:
    'A gentleman from the Morning Chronicle wishes to write up the covert, and has come all the way to the clearing to do it. He wants a hero and is not particular whom. {officer} happens to be standing nearest.',
  ...staged((s, pick) => (freeHands(s).length ? { ...people('wetherby'), officer: pick(freeHands(s)).id } : null)),
  options: [
    {
      id: 'officer',
      label: 'Give him {officer}',
      effects: [record('officer', 1, 'Written up in the Morning Chronicle'), tier('wetherby', -1)],
      result:
        'The paragraph makes {officer} the terror of the Channel, on the strength of one patrol and a good profile. The board reads newspapers. So does {wetherby}, who holds that officers ought not to appear in them.',
    },
    {
      id: 'yourself',
      label: 'Be the hero yourself',
      effects: [renown(2), loyalty('officer', -1)],
      result:
        'You come out of it very well. {officer}, who showed the gentleman round for two hours and appears in print as ‘a subordinate’, reads the paragraph aloud to the mess in a level voice.',
    },
    {
      id: 'gate',
      label: 'Show him the gate',
      effects: fx(warm('wetherby')),
      result:
        'The gentleman is put on the Dover coach with his notebook empty. {wetherby} hears of it and remarks that discretion in an aviator is rarer than a comet.',
    },
  ],
}

const hustings: EventTemplate = {
  id: 'hustings',
  once: true,
  category: 'society',
  title: 'Colours at the Hustings',
  body:
    '{barham}’s man is standing for Maldon, and his lordship would think it a pretty thing if a dragon flew over the hustings in his colours. The other candidate is a great-nephew of {ashcombe}’s, and the regulation against it was drafted by {wetherby} himself.',
  when: (s) => s.dragons.length > 0 && tierOf(s, 'barham') >= -1,
  cast: () => people('barham', 'ashcombe', 'wetherby'),
  options: [
    {
      id: 'fly',
      label: 'Fly his colours',
      needs: { freeDragon: true },
      effects: fx(warm('barham'), coin(15), tier('wetherby', -1), tier('ashcombe', -1)),
      result:
        'Three passes over the market-place carry the election, the other side’s voters having mostly gone home. {barham} sends fifteen guineas for expenses. {wetherby} sends a copy of the regulation, underlined, and {ashcombe} knows whose dragon it was.',
    },
    {
      id: 'refuse',
      label: 'Refuse, and cite the regulation',
      effects: fx(tier('barham', -1), warm('wetherby')),
      result:
        'You write that the Corps does not canvass. {wetherby} has your letter copied into the precedent book. {barham} loses Maldon by eleven votes and knows where at least eleven of them went.',
    },
    {
      id: 'dine',
      label: 'Dine his committee instead',
      needs: { coin: 10 },
      effects: [coin(-10)],
      result:
        'You stand the committee a dinner at the Blue Boar and leave the dragon at home. {barham} allows that it was civil, and does not quite lay the result at your door.',
    },
  ],
}

const pikeCalls: EventTemplate = {
  id: 'pike-calls',
  once: true,
  category: 'society',
  title: 'Captain Pike Calls',
  body:
    '{pike} lands in your clearing unannounced and takes his tea standing. He proposes that your two wings exchange patrol reports directly, plain and complete, without waiting a month for the Admiralty to lose them. He does not propose that {fane} be told.',
  when: (s) => tierOf(s, 'pike') >= 0 && tierOf(s, 'pike') < 2 && s.dragons.length > 0,
  cast: () => people('pike', 'fane', 'wetherby'),
  options: [
    {
      id: 'plain',
      label: 'Deal plainly with him',
      effects: fx(warm('pike'), tier('fane', -1)),
      result:
        'The first packet from the north comes within the week, in {pike}’s own square hand, and is worth a month of Admiralty circulars. {fane} learns that he has been left out of something, which is the one thing he cannot bear.',
    },
    {
      id: 'decline',
      label: 'Say that reports go by the Admiralty',
      effects: fx(warm('wetherby')),
      result:
        '{pike} looks at you, says ‘As you like’, and finishes his tea. {wetherby}, when he hears of it, is gratified to find one commander who knows what a proper channel is.',
    },
    {
      id: 'sell',
      label: 'Agree, and sell copies to {fane}',
      effects: fx(coin(15), warm('fane'), queue('pike-learns', 4)),
      result:
        '{fane} pays fifteen guineas for the first packet and thinks it cheap. It is an excellent arrangement for as long as it lasts.',
    },
  ],
}

const returns: EventTemplate = {
  id: 'returns',
  category: 'society',
  title: 'The Quarterly Returns',
  body:
    'The quarterly returns of beef consumed, harness condemned and leather expended are six weeks late, and {wetherby} has begun to sign himself ‘your obedient servant’ in a manner that is plainly a threat. The forms run to forty pages. So does the patrol you would have to give up to fill them in.',
  when: (s) => s.dragons.length > 0,
  cast: () => people('wetherby'),
  options: [
    {
      id: 'desk',
      label: 'Spend the week at the desk',
      effects: fx(warm('wetherby'), renown(-1)),
      result:
        'The returns go up to London complete, in triplicate, with the beef correct to the pound. {wetherby} is moved. The Channel went unwatched off your station for four days, and that was noticed too.',
    },
    {
      id: 'clerk',
      label: 'Hire a clerk from Dover',
      needs: { coin: 10 },
      effects: fx(coin(-10), warm('wetherby')),
      result:
        'An attorney’s clerk does in two days what would have taken you seven, and invents nothing that can be proved. {wetherby} writes that he wishes all his commanders were so exact.',
    },
    {
      id: 'patrol',
      label: 'Fly the patrol and let him wait',
      effects: [renown(1), tier('wetherby', -1)],
      result:
        'You take a privateer’s number off Dungeness while the forms gather dust. {wetherby} writes again, and this time does not sign himself your servant of any kind.',
    },
    {
      id: 'grace',
      label: 'Ask {wetherby} for another month',
      needs: { tierAtLeast: { figure: 'wetherby', tier: 2 } },
      effects: [renown(1)],
      result:
        '{wetherby} enters the covert as ‘returns pending, by arrangement’, a category he has just invented on your account. The patrol is flown, and the forms wait upon your convenience.',
    },
  ],
}

const friendIndeed: EventTemplate = {
  id: 'friend-indeed',
  category: 'society',
  title: 'A Friend Indeed',
  weight: 2,
  body:
    '{friend} has been thinking about you, which with a friend of this weight is an event. A note comes round asking, in so many words, what would be of most use to the covert just now, and adding that a plain answer will be taken kindly.',
  ...staged((s, pick) => {
    const friends = s.figures.filter((f) => f.role === 'patron' && f.tier >= 2)
    const officers = freeHands(s)
    return friends.length && officers.length ? { friend: pick(friends).id, officer: pick(officers).id } : null
  }),
  options: [
    {
      id: 'money',
      label: 'Say the covert is short of money',
      effects: [coin(20)],
      result: 'A draft for twenty guineas arrives by return, with a line asking you not to mention it.',
    },
    {
      id: 'word',
      label: 'Ask for a word at the Admiralty',
      effects: (s) => (listAhead(s) ? [edge(1)] : [renown(2)]),
      result:
        '{friend} dines with a commissioner on Friday and mentions your covert over the fish, as a thing that everybody knows to be well run.',
    },
    {
      id: 'officer',
      label: 'Ask for a kindness to {officer}',
      effects: [record('officer', 1, 'Taken up by a patron of the Corps')],
      result:
        '{officer} is asked to dine, is talked of, and comes home with a reputation that was made in a single evening by somebody else.',
    },
  ],
}

const inTheHouse: EventTemplate = {
  id: 'in-the-house',
  once: true,
  category: 'society',
  title: 'Mentioned in the House',
  weight: 2,
  body:
    '{barham} is to speak on the Navy Estimates, and proposes to hold up your covert as proof of what the Corps can do when the Admiralty does not starve it. It would make your name. It would make it at the particular expense of {cray}, who will be sitting under the gallery.',
  when: (s) => tierOf(s, 'barham') >= 2 && s.dragons.length > 0,
  cast: () => people('barham', 'cray'),
  options: [
    {
      id: 'named',
      label: 'Let him name you',
      effects: [renown(3), tier('cray', -1)],
      result:
        'You are in every newspaper for three days as the commander who does much with little. {cray} reads all of them, and has drawn the conclusion that you are {barham}’s creature.',
    },
    {
      id: 'both',
      label: 'Ask him to praise the Admiralty too',
      effects: fx(tier('barham', -1), warm('cray')),
      result:
        'The speech comes out even-handed and therefore useless, and {barham} tells you that he does not keep friends in order to be edited by them. {cray}, expecting an ambush, is surprised into something like regard.',
    },
    {
      id: 'omit',
      label: 'Beg to be left out',
      effects: [renown(-1)],
      result: 
        '{barham} holds up a Scottish covert instead, whose commander is in every newspaper by Friday. Modesty, he tells you, is a luxury for officers who have already been promoted.',
    },
  ],
}

const berkeleySquare: EventTemplate = {
  id: 'berkeley-square',
  once: true,
  category: 'society',
  title: 'Berkeley Square, Thursday',
  weight: 2,
  body:
    '{ashcombe} is giving a small dinner for the First Lord’s sister, who chooses half the Admiralty’s opinions for it. She offers you one chair, to fill as you think best, and observes that young officers are remembered by those who have sat beside them.',
  ...staged(
    (s, pick) => {
      const guests = s.figures.filter((f) => f.role === 'admiralty' && f.tier >= -1)
      if (!freeHands(s).length || !guests.length) return null
      return { ...people('ashcombe'), officer: pick(freeHands(s)).id, guest: pick(guests).id }
    },
    (s) => tierOf(s, 'ashcombe') >= 2 && listAhead(s),
  ),
  options: [
    {
      id: 'officer',
      label: 'Send {officer}',
      effects: [record('officer', 1, 'Dined in Berkeley Square')],
      result:
        '{officer} is placed beside the First Lord’s sister, answers eleven questions about dragons, and uses the right fork throughout. {ashcombe} reports that an impression was made.',
    },
    {
      id: 'introduce',
      label: 'Ask to be seated by {guest}',
      effects: fx(warm('guest')),
      result:
        '{guest} is of the party, and you are placed at his elbow. He finds, somewhat to his surprise, that an aviator can manage a fork and a conversation at once. {ashcombe} watches from the head of the table like a general whose flank attack has gone in.',
    },
    {
      id: 'list',
      label: 'Go, and talk of the list',
      effects: [edge(1)],
      result:
        'You are not subtle, and {ashcombe} raises an eyebrow at the soup. But the First Lord’s sister now knows that your covert has a name going up, and she is a lady who repeats things.',
    },
  ],
}

export const SOCIETY: EventTemplate[] = [
  twoCards,
  launching,
  inquiry,
  oliveBranch,
  faneBusy,
  doorAjar,
  dragonToTea,
  cardTable,
  footOfTheTable,
  vacancy,
  clerksWhisper,
  chronicle,
  hustings,
  pikeCalls,
  returns,
  friendIndeed,
  inTheHouse,
  berkeleySquare,
]
