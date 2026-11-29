import { STANDING_MARGIN } from '../../balance'
import type { EventTemplate } from '../../types'
import {
  bestFriend,
  coin,
  edge,
  flag,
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
  slight,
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
      effects: fx(warm('barham'), slight('ashcombe', -1, 'you sat at another’s table on the night of her rout')),
      result:
        'You are pointed at four times and asked twice whether dragons can be taught to vote. {barham} is satisfied. {ashcombe}’s footman, who was sent out to count the carriages in the square, has reported yours absent.',
    },
    {
      id: 'ashcombe',
      label: 'Go to {ashcombe}’s rout',
      effects: fx(warm('ashcombe'), slight('barham', -1, 'you went to another’s rout on the night of his dinner')),
      result:
        '{ashcombe} presents you to a duchess as ‘my aviator’, which is understood to be a promotion. {barham} dined beside an empty chair and has mentioned it at two clubs.',
    },
    {
      id: 'neither',
      label: 'Plead duty, and owe them both an evening',
      effects: [renown(1), queue('host-remembers', 3)],
      result:
        'You fly the evening patrol, which is at least honest work, and both your notes are received with civility. {ashcombe}’s reply is much the more civil of the two, which is a bad sign, and neither host supposes the matter closed.',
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
  when: (s) => tierOf(s, 'harcourt') >= -1 && sound(s).length > 0,
  cast: () => people('harcourt', 'ashcombe'),
  options: [
    {
      id: 'attend',
      label: 'Circle over the launching',
      needs: { freeDragon: true },
      effects: fx(warm('harcourt'), coin(10), slight('ashcombe', -1, 'you circled over a sugar-merchant’s launching')),
      result:
        '{harcourt} presses ten guineas on you ‘for the beast’s dinner’ and has the newspapers told that the Corps attended. {ashcombe} takes in three newspapers, and has had your name taken off her Thursdays.',
    },
    {
      id: 'decline',
      label: 'Send your regrets',
      effects: [slight('harcourt', -1, 'you would not circle over his launching')],
      result:
        'The Amelia goes down the ways under an empty sky. {harcourt} tells his guests that the Corps is stretched very thin this season, and does not believe a word of it.',
    },
    {
      id: 'introduce',
      label: 'Ask {ashcombe} to receive him',
      needs: { tierAtLeast: { figure: 'ashcombe', tier: 2 } },
      effects: [tier('harcourt', 2), slight('ashcombe', -1, 'you asked her to receive {harcourt}')],
      result:
        'It costs you a good deal of your credit with {ashcombe}, who does not care to be asked such things, but {harcourt} is given twenty minutes and a cup of tea in Berkeley Square. He comes out a foot taller and tells you, with real feeling, that he will not forget it.',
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
  when: (s) => s.dragons.length > 0 && ['fane', 'pike', 'cray'].every((id) => tierOf(s, id) > -3),
  cast: () => people('fane', 'pike', 'cray'),
  options: [
    {
      id: 'pike',
      label: 'Speak for {pike}',
      effects: [earn('pike'), slight('fane', -1, 'you spoke for {pike} before the board')],
      result:
        'You give the board the times, in order, from your own log. {pike} nods to you once on the stairs, and is understood by those who know him to have made a speech. {fane} is less brief about it.',
    },
    {
      id: 'fane',
      label: 'Let {fane}’s account stand',
      effects: fx(warm('fane'), slight('pike', -1, 'you let {fane}’s account of Flamborough Head stand')),
      result:
        'The board finds that the Northern Wing was dilatory. {fane} sends you a dozen of claret. {pike}, who knows exactly who carried those signals, sends nothing at all.',
    },
    {
      id: 'forget',
      label: 'Remember nothing useful',
      effects: [slight('cray', -1, 'you remembered nothing useful before his board')],
      result:
        'You tell the board that the weather was thick and your recollection thicker. Neither captain can say that you spoke against him. {cray}, who sits on the board and has read your log, writes one word beside your name, and it is not a kind one.',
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
  when: (s) => tierOf(s, 'fane') <= -1 && tierOf(s, 'fane') > -3 && listWithin(s, 4),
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
      effects: fx(warm('wexford'), slight('fane', -1, 'you told Mrs Wexford what he was selling')),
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
    'You learn at third hand that {fane} has been dining out on your covert: a clearing in a wood, he calls it, and a commander who mistakes luck for merit. The story has reached the Admiralty, where it was thought amusing and is beginning to be believed.',
  when: (s) => tierOf(s, 'fane') === -2,
  cast: () => people('fane', 'pike'),
  options: [
    {
      id: 'answer',
      label: 'Answer him before the coffee-room',
      effects: [renown(1), slight('fane', -1, 'you answered him before the whole coffee-room')],
      result:
        'You ask {fane}, in the hearing of forty officers, which of his own flights he would care to set beside yours. The room enjoys it very much. He does not, and a man of his vanity never forgives a laugh.',
    },
    {
      id: 'call',
      label: 'Ride over to Kent and make peace',
      needs: { renown: 2 },
      effects: fx(renown(-2), warm('fane')),
      result:
        'You call on {fane} in his own mess and say that the quarrel has gone on long enough. He is gracious in victory, and lets it be known in three counties that you came to him. The story of the clearing is dropped, and the story of the visit takes its place.',
    },
    {
      id: 'pike',
      label: 'Ask {pike} to have a word',
      needs: { tierAtLeast: { figure: 'pike', tier: 1 } },
      effects: fx(slight('pike', -1, 'you asked him to rein in a brother captain'), warm('fane')),
      result:
        '{pike} hears you out, says ‘Very well’, and goes. What he says to {fane} is not recorded, but it is brief and it answers. {pike} lets you see that he does not care to be anybody’s second, and that he will not be yours twice.',
    },
  ],
}

const doorAjar: EventTemplate = {
  id: 'door-ajar',
  category: 'society',
  title: 'A Door Left Ajar',
  weight: 2,
  body:
    'It reaches you by a roundabout road that {foe} might yet be brought to think better of you. The road runs through a handsome subscription or a public civility, and neither is to be had cheap.',
  ...staged((s, pick) => {
    const foes = s.figures.filter((f) => f.tier <= -2 && f.id !== 'fane')
    return foes.length ? { foe: pick(foes).id } : null
  }),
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
      needs: { renown: 3 },
      effects: fx(renown(-3), warm('foe')),
      result:
        'You say, where it will be repeated, that you were hasty and {foe} was right. It is repeated everywhere, with improvements. {foe} is seen to be gracious about it.',
    },
    {
      id: 'leave',
      label: 'Leave the door where it is',
      effects: [],
      result:
        'You have your pride and you mean to keep it. {foe} has not changed, and will be heard from again.',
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
    (s, pick) => (sound(s).length ? { ...people('ashcombe', 'cray', 'barham'), dragon: pick(sound(s)).id } : null),
    (s) => tierOf(s, 'ashcombe') >= 0 && tierOf(s, 'ashcombe') < 2,
  ),
  options: [
    {
      id: 'richmond',
      label: 'Bring {dragon} to Richmond',
      effects: fx(warm('ashcombe'), slight('cray', -1, 'you took a dragon to a lady’s lawn at Richmond')),
      result:
        '{dragon} admires the lake, declines an ice, and asks a marchioness whether her emeralds are real. {ashcombe} has not been so pleased with a guest in years. {cray} reads of it in the Morning Post and wishes to know whether the Corps is now a travelling menagerie.',
    },
    {
      id: 'covert',
      label: 'Invite her to the covert instead',
      effects: fx(warm('ashcombe'), slight('barham', -1, 'you had his rival to the covert')),
      result:
        'A countess is given tea in a clearing. {dragon} is told to be agreeable and very nearly is, and {ashcombe} goes home with mud to the ankle and a story that will last her a year. {barham}, who has always spoken of the covert as his own, learns who has been taking tea in it.',
    },
    {
      id: 'decline',
      label: 'Explain that dragons do not pay calls',
      effects: [slight('ashcombe', -1, 'you would not bring your dragon to her lawn')],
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
    '{wexford} plays whist on Tuesdays for stakes that would alarm a bishop, and has sent you a card. {fane} is of the party, playing on credit as usual, and you are placed at his table. She will be watching how you play him.',
  when: (s) => tierOf(s, 'wexford') >= -1 && tierOf(s, 'wexford') < 2,
  cast: () => people('wexford', 'fane'),
  options: [
    {
      id: 'win',
      label: 'Take {fane}’s money',
      effects: fx(warm('wexford'), coin(10), slight('fane', -1, 'you took his money at {wexford}’s table')),
      result:
        '{fane} plays as he flies, for the gallery, and you take ten guineas off him simply by attending to your cards. {wexford} cashes his note of hand on the spot, at a discount, and remarks that she likes a guest who can count. {fane} pays with a look, and will pay you again in some other coin.',
    },
    {
      id: 'throw',
      label: 'Let {fane} win',
      needs: { coin: 10 },
      effects: fx(coin(-10), warm('fane'), slight('wexford', -1, 'you let {fane} win at her table')),
      result:
        'You lead the wrong suit twice, and {fane} rises a winner for the first time this season, in high good humour with you. {wexford} watched the second lead from across the room. She says nothing, and deals you out of the next rubber.',
    },
    {
      id: 'rise',
      label: 'Play for sixpences and rise early',
      effects: [slight('wexford', -1, 'you played for sixpences at her table and rose early')],
      result:
        'You risk nothing and lose nothing, and are in your bed by eleven. {wexford} does not ask twice a guest who treats her table as a hazard to be got through, and tells you so by not asking.',
    },
  ],
}

const footOfTheTable: EventTemplate = {
  id: 'foot-of-the-table',
  once: true,
  category: 'society',
  title: 'The Foot of the Table',
  body:
    '{cray} dines the sea-officers at Portsmouth and has placed the aviators below the salt, with {officer} beside you. Over the port he proposes the health of ‘the menagerie, God help us’, and the table looks to see how you will take it. So does {officer}.',
  ...staged((s, pick) => (hands(s).length ? { ...people('cray'), officer: pick(hands(s)).id } : null)),
  options: [
    {
      id: 'laugh',
      label: 'Laugh with the table',
      effects: fx(warm('cray'), loyalty('officer', -1)),
      result:
        'You laugh, and {cray} decides that you are a sensible sort of creature for an aviator. {officer} drinks the toast in water and does not speak on the road home. The mess knows by morning which way its commander laughed.',
    },
    {
      id: 'answer',
      label: 'Answer for the Corps',
      effects: [renown(1), slight('cray', -1, 'you answered him across the table')],
      result:
        'You rise and give them the Corps, which was over Brest last week while the Navy was at dinner. There is a silence, and then some stamping from the junior end of the table. {cray} does not stamp, and does not ask you to Portsmouth again.',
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
  ...staged(
    (s, pick) => (hands(s).length ? { ...people('barham', 'wexford'), officer: pick(hands(s)).id } : null),
    (s) => tierOf(s, 'barham') >= -1 && tierOf(s, 'wexford') >= -1,
  ),
  options: [
    {
      id: 'barham',
      label: 'Write for {barham}’s man',
      effects: fx(warm('barham'), slight('wexford', -1, 'you wrote for {barham}’s man over her cousin')),
      result:
        '{barham}’s man has the post and the covert has his beef, which is no worse than before. {wexford} observes that she had taken you for a person who could count, and that she does not often have to revise an opinion.',
    },
    {
      id: 'wexford',
      label: 'Write for {wexford}’s cousin',
      effects: fx(warm('wexford'), slight('barham', -1, 'you wrote for {wexford}’s cousin over his man')),
      result:
        'The cousin is appointed, and the accounts balance for the first time in living memory. {barham} had as good as promised the place elsewhere, and does not enjoy finding that his word was only a word.',
    },
    {
      id: 'own',
      label: 'Write for the covert’s own quartermaster',
      effects: [
        loyalty('officer', 1),
        slight('barham', -1, 'you wrote for the covert’s quartermaster over his man'),
        slight('wexford', -1, 'you wrote for the covert’s quartermaster over her cousin'),
      ],
      result:
        'The covert’s quartermaster, who has fed dragons honestly for twenty years, has the post, and {officer} carries the news round the mess as a thing that has never happened before. {barham} and {wexford} find, for once, that they agree. Each had counted on you, and each has been shown what the counting was worth.',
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
      effects: [coin(-15), edge(1), queue('clerk-talks', 3)],
      result:
        'Fifteen guineas change pockets under the arch of the Horse Guards. You learn which commissioner likes to hear his own opinions quoted back to him, and you see to it that he hears them.',
    },
    {
      id: 'ask',
      label: 'Ask {wetherby} outright',
      needs: { tierAtLeast: { figure: 'wetherby', tier: 1 } },
      effects: [slight('wetherby', -1, 'you asked him outright what his clerks had whispered'), edge(1)],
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
      effects: [record('officer', 1, 'Written up in the Morning Chronicle'), slight('wetherby', -1, 'you put your officer in the newspapers')],
      result:
        'The paragraph makes {officer} the terror of the Channel, on the strength of one patrol and a good profile. The board reads newspapers. So does {wetherby}, who holds that officers ought not to appear in them.',
    },
    {
      id: 'yourself',
      label: 'Be the hero yourself',
      effects: [renown(3), loyalty('officer', -1), slight('wetherby', -1, 'you made yourself the hero of the Chronicle')],
      result:
        'You come out of it very well. {officer}, who showed the gentleman round for two hours and appears in print as ‘a subordinate’, reads the paragraph aloud to the mess in a level voice, and has stopped volunteering. {wetherby} holds that officers ought not to appear in newspapers, and makes no exception for commanders.',
    },
    {
      id: 'gate',
      label: 'Show him the gate',
      effects: fx(warm('wetherby'), loyalty('officer', -1)),
      result:
        'The gentleman is put on the Dover coach with his notebook empty. {wetherby} hears of it and remarks that discretion in an aviator is rarer than a comet. {officer}, who had already written home that there was to be a paragraph, is less struck by your discretion, and says so in the mess.',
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
      effects: fx(warm('barham'), coin(15), slight('wetherby', -1, 'you flew {barham}’s colours over the hustings at Maldon'), slight('ashcombe', -1, 'you flew {barham}’s colours against her great-nephew')),
      result:
        'Three passes over the market-place carry the election, the other side’s voters having mostly gone home. {barham} sends fifteen guineas for expenses. {wetherby} sends a copy of the regulation, underlined, and {ashcombe} knows whose dragon it was.',
    },
    {
      id: 'refuse',
      label: 'Refuse, and cite the regulation',
      effects: fx(slight('barham', -1, 'you would not fly his colours at Maldon'), warm('wetherby')),
      result:
        'You write that the Corps does not canvass. {wetherby} has your letter copied into the precedent book. {barham} loses Maldon by eleven votes and knows where at least eleven of them went.',
    },
    {
      id: 'dine',
      label: 'Dine his committee instead',
      needs: { coin: 10 },
      effects: [coin(-10), slight('ashcombe', -1, 'you dined the committee that stood against her great-nephew')],
      result:
        'You stand the committee a dinner at the Blue Boar and leave the dragon at home. {barham} allows that it was civil, and does not quite lay the result at your door. {ashcombe} has the name of everyone who sat down against her great-nephew, and yours is on it.',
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
      effects: fx(warm('pike'), slight('fane', -1, 'you dealt with Pike behind his back')),
      result:
        'The first packet from the north comes within the week, in {pike}’s own square hand, and is worth a month of Admiralty circulars. {fane} learns that he has been left out of something, which is the one thing he cannot bear.',
    },
    {
      id: 'decline',
      label: 'Say that reports go by the Admiralty',
      effects: fx(warm('wetherby'), slight('pike', -1, 'you sent him round by the Admiralty like a stranger')),
      result:
        '{pike} looks at you, says ‘As you like’, and leaves his tea standing. He is not a man who makes an offer twice, and it will be long before he makes you another of any kind. {wetherby}, when he hears of it, is gratified to find one commander who knows what a proper channel is.',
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
  ...staged(
    (s, pick) => (hands(s).length ? { ...people('wetherby'), officer: pick(hands(s)).id } : null),
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'desk',
      label: 'Spend the week at the desk',
      needs: { renown: 1 },
      effects: fx(warm('wetherby'), renown(-1)),
      result:
        'The returns go up to London complete, in triplicate, with the beef correct to the pound. {wetherby} is moved. The Channel went unwatched off your station for four days, and that was noticed too.',
    },
    {
      id: 'officer',
      label: 'Set {officer} to the forms',
      effects: fx(warm('wetherby'), loyalty('officer', -1)),
      result:
        '{officer} counts condemned harness for four days and is correct to the last buckle. {wetherby} writes that he wishes all his commanders were so exact. {officer}, who joined the Corps to fly, has taken to saying ‘Sir’ in the voice of a clerk addressing a ledger.',
    },
    {
      id: 'patrol',
      label: 'Fly the patrol and let him wait',
      effects: [renown(1), slight('wetherby', -1, 'you let his returns wait on a patrol')],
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
      effects: [renown(3), slight('cray', -1, 'you let your name be made at his expense in the House')],
      result:
        'You are in every newspaper for three days as the commander who does much with little. {cray} reads all of them, and has drawn the conclusion that you are {barham}’s creature.',
    },
    {
      id: 'both',
      label: 'Ask him to praise the Admiralty too',
      effects: fx(slight('barham', -1, 'you made him praise the Admiralty in his own speech'), warm('cray')),
      result:
        'The speech comes out even-handed and therefore useless, and {barham} tells you that he does not keep friends in order to be edited by them. {cray}, expecting an ambush, is surprised into something like regard.',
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
      const guests = s.figures.filter((f) => f.role === 'admiralty' && f.tier >= -1 && f.tier < 2)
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

const whisper: EventTemplate = {
  id: 'whisper-at-the-admiralty',
  category: 'society',
  title: 'A Whisper at the Admiralty',
  body:
    'It is being said in Whitehall that your last returns flatter the covert, and that a commander with your luck ought to be watched. Nobody has said it to you. The road the story travelled leads back, by way of two dinners and a clerk, to {foe}.',
  ...staged(
    (s, pick) => {
      const foes = s.figures.filter((f) => f.tier === -2 && f.id !== 'fane')
      if (!foes.length) return null
      const foe = pick(foes).id
      return { foe, friend: bestFriend(s, foe) }
    },
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'bear',
      label: 'Let it pass',
      needs: { renown: 3 },
      effects: [renown(-3)],
      result:
        'You say nothing, on the principle that a lie dies of neglect. This one is well nourished: {foe} sees to that, and before long a commissioner has asked to see your logs. Silence, it turns out, is read at the Admiralty as assent.',
    },
    {
      id: 'answer',
      label: 'Answer it, and name {foe}',
      effects: [renown(-1), slight('foe', -1, 'you named {foe} to the Admiralty')],
      result:
        'You send up your logs unasked, with a covering letter that names {foe} as the author of the story. The logs are found correct, though it is not forgotten that they had to be looked at. {foe} has been called a liar in writing, and is not a person to let that rest.',
    },
    {
      id: 'friend',
      label: 'Ask {friend} to contradict it',
      needs: { tierAtLeast: { figure: 'friend', tier: 2 } },
      effects: [],
      result:
        '{friend} says at the right table, in the right voice, that the story is nonsense and its author knows it. Nothing more is heard of your returns. {foe} learns that you have friends who will take the trouble, and likes you none the better for it.',
    },
  ],
}

const orderSteered: EventTemplate = {
  id: 'order-steered',
  category: 'society',
  title: 'An Order Goes Elsewhere',
  body:
    'A plum has been going begging at the Admiralty: an easy escort, flown before half London, with a paragraph in the Gazette at the end of it. It was as good as promised to your covert, and it has gone to {rival}’s wing instead. The minute that sent it there was drafted at {foe}’s suggestion.',
  ...staged(
    (s, pick) => {
      const foes = s.figures.filter((f) => f.tier <= -2 && f.role !== 'rival')
      return foes.length ? { foe: pick(foes).id, rival: pick(['fane', 'pike']) } : null
    },
    (s) => s.dragons.length > 0,
  ),
  options: [
    {
      id: 'swallow',
      label: 'Swallow it',
      needs: { renown: 2 },
      effects: [renown(-2)],
      result:
        'You wish {rival} joy of it and fly your own patrols. {rival} is cheered from Greenwich to Westminster. It is noticed that your covert was passed over, and {foe} takes care that it is noticed by the right people.',
    },
    {
      id: 'protest',
      label: 'Protest to the board',
      effects: [renown(1), slight('foe', -1, 'you protested to the board about the order'), slight('rival', -1, 'you protested to the board about the order')],
      result:
        'The board, which dislikes a fuss, divides the escort between the two wings, and your dragon has the half that passes Westminster. {rival} had counted on the whole and does not thank you for the half. {foe} has been overruled in front of clerks, and will not forget who brought it about.',
    },
    {
      id: 'share',
      label: 'Ask {rival} to share it',
      needs: { tierAtLeast: { figure: 'rival', tier: 1 } },
      effects: [slight('rival', -1, 'you asked for a share of an order already given')],
      result:
        '{rival} hears you out and gives up a place in the escort, since you ask it. He makes it plain that he was asked, and that between commanders such a thing is asked once. {foe} learns that the plum was shared after all, and is put out.',
    },
  ],
}

const spite: EventTemplate = {
  id: 'spite',
  category: 'society',
  title: 'Spite',
  weight: 2,
  body:
    '{officer} was to have been commended by name in Saturday’s Gazette, and the paragraph has been struck out on the morning of printing. It cost {foe} a favour that will not be granted twice, and gained nothing whatever. Those who know {foe} say that this is exactly the point.',
  ...staged((s, pick) => {
    const foes = s.figures.filter((f) => f.tier <= -3)
    if (!foes.length || !freeHands(s).length) return null
    const foe = pick(foes).id
    return { foe, friend: bestFriend(s, foe), officer: pick(freeHands(s)).id }
  }),
  options: [
    {
      id: 'bear',
      label: 'Bear it in silence',
      effects: [record('officer', -1), loyalty('officer', -1)],
      result:
        'The Gazette appears without the paragraph, and you let it. {officer} had written home that it was coming, and now learns that the commander means to do nothing. An officer forgives an enemy for that a good deal sooner than a commander.',
    },
    {
      id: 'credit',
      label: 'Give {officer} your own credit',
      needs: { renown: 3 },
      effects: [renown(-3), loyalty('officer', 1)],
      result:
        'You rewrite your own despatch so that the work is {officer}’s by name and yours hardly at all, and send it up over {foe}’s head. It prints. {officer} reads it twice and says that it will not be forgotten; the Admiralty reads it once and concludes that the commander did little.',
    },
    {
      id: 'submit',
      label: 'Make your submission to {foe}',
      needs: { renown: 4 },
      effects: [tier('foe', 1), renown(-4)],
      result:
        'You go to {foe} and say, before witnesses of {foe}’s choosing, that you were in the wrong from the beginning. It is the most expensive sentence you have spoken this year. The paragraph is allowed to print, and {foe} is heard to say that you may yet learn manners.',
    },
    {
      id: 'friend',
      label: 'Leave it to {friend}',
      needs: { tierAtLeast: { figure: 'friend', tier: 3 } },
      effects: [loyalty('officer', 1)],
      result:
        '{friend} does not write to the Gazette. {friend} calls upon its proprietor, and the paragraph prints on Monday with a line of apology above it. {officer} has learnt what sort of friends the covert keeps, and so has {foe}.',
    },
  ],
}

const QUARREL: Record<string, string> = {
  barham: 'cray',
  ashcombe: 'barham',
  harcourt: 'ashcombe',
  wexford: 'fane',
  fane: 'pike',
  pike: 'fane',
  wetherby: 'cray',
  cray: 'barham',
}

const noMatterWhat: EventTemplate = {
  id: 'no-matter-what',
  category: 'society',
  title: '{friend} Goes Up to Town',
  weight: 3,
  body:
    'It is being said that the Admiralty has begun to weigh your command. {friend} has heard it too, and has not waited to be asked: a note comes round wanting to know only how far you wish the matter carried. To carry it the whole way would mean an open quarrel with {enemy}, who would forgive neither of you.',
  ...staged(
    (s, pick) => {
      const friends = s.figures.filter((f) => f.tier >= 3 && tierOf(s, QUARREL[f.id]) > -3)
      if (!friends.length) return null
      const friend = pick(friends).id
      return { friend, enemy: QUARREL[friend] }
    },
    (s) => s.dragons.length > 0 && s.renown - s.expectation < STANDING_MARGIN,
  ),
  options: [
    {
      id: 'all',
      label: 'Let {friend} carry it the whole way',
      effects: [renown(5), slight('enemy', -1, 'you let {friend} carry a quarrel the whole way on your account')],
      result:
        '{friend} tells the First Lord, in a room full of people, that the covert is the best run on the south coast, and that anyone who says otherwise may say it to {friend}. Nobody does. {enemy} was in the room, and from that hour has you down as {friend}’s creature.',
    },
    {
      id: 'word',
      label: 'Ask for a quiet word only',
      effects: [renown(2)],
      result:
        '{friend} speaks to two commissioners privately and quarrels with nobody. The weighing of your command is put off. {friend} would have done a great deal more, and tells you so, a little hurt at being asked for so little.',
    },
  ],
}

const namedKey = (figureId: string): string => `named:${figureId}`

const nameIt: EventTemplate = {
  id: 'name-it',
  category: 'society',
  title: 'Anything in Reason',
  weight: 3,
  body:
    '{friend} has you to dine alone, which is not done for acquaintances, and over the second bottle says what people of that weight say perhaps twice in a lifetime: name it. There is no account kept between you now. But even such a friend can do only one great thing in a season, and {officer} has hopes of being it.',
  ...staged((s, pick) => {
    const friends = s.figures.filter((f) => f.tier >= 3 && !s.flags[namedKey(f.id)])
    return friends.length && freeHands(s).length
      ? { friend: pick(friends).id, officer: pick(freeHands(s)).id }
      : null
  }),
  options: [
    {
      id: 'list',
      label: 'Ask {friend} to stand behind your candidate',
      effects: (_s, slots) => [edge(2), flag(namedKey(slots.friend), 1)],
      result:
        '{friend} lets it be known, without raising a voice, whose candidate is to be looked on kindly at the next list. Boards are made of men who dine out, and every one of them has heard it by Friday.',
    },
    {
      id: 'name',
      label: 'Ask {friend} to make your name',
      effects: (_s, slots) => [renown(4), flag(namedKey(slots.friend), 1)],
      result:
        '{friend} speaks of your covert wherever it will be repeated, and it is repeated everywhere. You are shortly an officer of whom people have heard, which at the Admiralty is very nearly the same thing as an officer of merit.',
    },
    {
      id: 'officer',
      label: 'Ask {friend} to make {officer}’s career',
      effects: (_s, slots) => [
        record('officer', 2, 'Taken up by a great friend of the covert'),
        loyalty('officer', 1),
        flag(namedKey(slots.friend), 1),
      ],
      result:
        '{officer} is sent for, looked over, and spoken of in three houses where commissioners dine. No board will now need the name spelt out. {officer} knows who asked it, and that you might have asked for yourself.',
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
  whisper,
  orderSteered,
  spite,
  noMatterWhat,
  nameIt,
]
