import { POWER } from '../balance'
import type { GameState, OrderTemplate } from '../types'

const pair = (s: GameState) => s.dragons.length >= 2
const fighter = (s: GameState) => s.dragons.some((d) => POWER[d.breed] >= 2)
const unflown = (title: string) => (s: GameState) => !s.chronicle.some((line) => line.includes(`: ${title}, `))
const weight = (n: number) => (s: GameState) => pair(s) && s.dragons.reduce((sum, d) => sum + POWER[d.breed], 0) >= n

export const ALL_ORDERS: OrderTemplate[] = [
  {
    id: 'despatch',
    title: 'Despatches for Plymouth',
    body:
      'A satchel of despatches must be in the Port Admiral’s hand at Plymouth by morning. The weather over Dartmoor is described by the Admiralty as seasonable, which commits them to nothing.',
    asker: 'admiralty',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    success:
      'The despatches arrived dry and before breakfast, which the Port Admiral was heard to call unprecedented. {dragon} was given a sheep by the dockyard and has spoken well of the Navy since.',
    failure:
      'A squall over Dartmoor put {dragon} down in a bog for the night. The despatches arrived a day late and smelling of peat, and the Port Admiral has written to say so.',
  },
  {
    id: 'patrol',
    title: 'The Morning Patrol',
    body:
      'The coast from Dover to Dungeness wants looking at: every sail counted, every fishing-boat that is not fishing noted down. It is dull work, and the Admiralty reads every line of it.',
    asker: 'admiralty',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    success:
      'Forty-one sail counted and one lugger that had no business off Dymchurch reported to the revenue. {dragon} is of the opinion that the lugger ought to have been chased, and was overruled.',
    failure:
      'Fog came down off Folkestone and the patrol counted nothing but gulls. {dragon} clipped a church weathercock on the way home, and the parish has sent in a bill.',
  },
  {
    id: 'passenger',
    title: 'A Passenger for Harwich',
    body:
      'A King’s Messenger bound for Stockholm has missed his coach and must be put aboard the Harwich packet before the tide. He has never been on a dragon and has asked whether there is an inside seat.',
    asker: 'admiralty',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    success:
      'The Messenger was set down on the quay with ten minutes in hand and his eyes shut. He has since written to the Foreign Office that it is the only civilised way to travel.',
    failure:
      'The Messenger was ill over Colchester, the straps had to be seen to, and the packet sailed without him. {dragon} came down hard in the hurry and has strained a wing.',
  },
  {
    id: 'signals',
    title: 'Signals for the Blockade',
    body:
      'Fresh orders must be carried out to the squadron off Ushant and lowered to the flagship’s quarterdeck, in a rising sea, with her topmen watching. There is some danger in it, and a great deal of salt water.',
    asker: 'admiralty',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: true,
    success:
      '{dragon} held over a pitching quarterdeck as steadily as a gull while the bag went down on a line, and was cheered by the watch. The Admiral sent back his thanks and a ham.',
    failure:
      'The flagship’s deck was not where it had been a moment before. The orders went aboard wet, by boat, and {dragon} came home with a mizzen-stay’s mark across one wing.',
  },
  {
    id: 'lugger',
    title: 'The Lugger off Romney',
    body:
      'A French privateer lugger has been taking colliers off Romney Marsh. The Admiralty wants her harried and kept in sight until the Sandwich cutter can come up; she carries swivel guns and knows how to point them upwards.',
    asker: 'admiralty',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: true,
    success:
      'The lugger was worried from dawn until the cutter came up and took her, crew and all. There is prize-money in it, and {dragon} has asked to have the arithmetic explained.',
    failure:
      'The privateer’s swivels were better served than anyone had supposed, and she slipped away into the haze towards Boulogne. {dragon} is picking small shot out of one shoulder.',
  },
  {
    id: 'transports',
    title: 'The Transports to Lisbon',
    body:
      'Six transports are sailing for Lisbon, and the Admiralty wants a dragon overhead as far as Finisterre to carry signals and look for privateers. The risk is small. The absence is long.',
    asker: 'admiralty',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 3,
    notable: false,
    success:
      'All six transports were seen past Finisterre, in a station-keeping their commodore called tolerable. {dragon} has come home lean, salted, and full of opinions about Portuguese fish.',
    failure:
      'A gale in the Bay scattered the transports, and two of them had not been found again when {dragon} was obliged to turn for home. The commodore’s letter is short.',
  },
  {
    id: 'couriers',
    title: 'French Couriers over the Downs',
    body:
      'French courier-dragons have been crossing by night to drop letters for somebody in Kent. The Admiralty wants one of them met and turned back, which is work for a dragon with some weight to it.',
    asker: 'admiralty',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 2,
    awayTurns: 1,
    notable: true,
    when: fighter,
    success:
      'The Frenchman was met over Walmer and persuaded to go home, leaving his mailbag in a hop-garden. The Admiralty is reading the letters with close attention.',
    failure:
      'The French courier proved the quicker, and led {dragon} a dance as far as mid-Channel before vanishing into cloud. The letters were delivered, and {dragon} came back with a bitten flank.',
  },
  {
    id: 'battery',
    title: 'The Battery at Boulogne',
    body:
      'The Admiralty wants the battery above Boulogne counted gun by gun, from closer than anyone would choose. The gunners there have had a good deal of practice at dragons, and an officer may not come back from it.',
    asker: 'admiralty',
    difficulty: 3,
    stakes: 'officer',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: true,
    success:
      '{dragon} came home singed along one wing, with the battery counted gun by gun and its magazine marked on the chart. The Admiralty has asked for a fair copy.',
    failure:
      'The battery was a good deal better sited than the Admiralty had supposed. {dragon} came back through grapeshot with the sketch half made and the harness cut about.',
  },
  {
    id: 'agent',
    title: 'A Gentleman for the French Shore',
    body:
      'A gentleman with no name is to be landed by night in the dunes near Étaples, and fetched off again two nights later. If the patrols find the dragon on the ground, the Admiralty will regret the officer it lost.',
    asker: 'admiralty',
    difficulty: 3,
    stakes: 'officer',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: true,
    success:
      'The gentleman was landed and lifted without a shot fired, and went up to London in a closed carriage. He left {dragon} a bag of French sugar-plums and no name.',
    failure:
      'There were dragoons waiting in the dunes on the second night. {dragon} got off the sand under musketry, and the gentleman was not at the meeting-place.',
  },
  {
    id: 'wreck',
    title: 'The Wreck on the Goodwins',
    body:
      'An Indiaman is breaking up on the Goodwin Sands in a full gale, with forty people in her rigging and no boat able to live. A dragon might lift them off a few at a time, if it can hold the air at all, and an officer working the harness over that sea may not come back.',
    asker: 'admiralty',
    difficulty: 3,
    stakes: 'officer',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: true,
    success:
      'Seven trips, forty people, and not one left in the rigging. {dragon} slept for a day and a night afterwards, and the Deal boatmen have sent up a barrel of herring with their respects.',
    failure:
      'The gale would not let {dragon} hold over the wreck for more than a moment at a time. A handful were got off before she broke up, and the wind took its price in torn membrane.',
  },
  {
    id: 'barges',
    title: 'The Barges at Boulogne',
    body:
      'Bonaparte’s invasion barges are lying in rows in the basin at Boulogne, and the Admiralty wants two dragons to go in at dawn and burn what they can. The harbour is ringed with guns, and officers will be at hazard.',
    asker: 'admiralty',
    difficulty: 3,
    stakes: 'officer',
    dragons: 2,
    minPower: 2,
    awayTurns: 2,
    notable: true,
    when: pair,
    success:
      'Eleven barges were burnt to the waterline and a twelfth sunk by its own crew in the confusion. {dragon} led the way out through the smoke and is being unbearable about it.',
    failure:
      'The basin was awake and waiting. Both dragons were driven off with two barges scorched and a great deal of harness shot away, and {dragon} took a ball through the wing.',
  },
  {
    id: 'convoy',
    title: 'The Baltic Convoy',
    body:
      'The timber convoy is coming home through water where French dragons have lately been hunting. The Admiralty wants it covered the whole way in, and says plainly that a dragon sent on this may be lost.',
    asker: 'admiralty',
    difficulty: 4,
    stakes: 'dragon',
    dragons: 1,
    minPower: 2,
    awayTurns: 3,
    notable: true,
    when: fighter,
    success:
      'Every ship came in. Two French dragons looked at the convoy off the Dogger, looked at {dragon}, and went home, and the timber merchants have voted the covert a piece of plate.',
    failure:
      'A French heavyweight found the convoy before {dragon} did. Three ships were burnt in sight of the escort, and the timber merchants have written to the Admiralty at some length.',
  },
  {
    id: 'decoy',
    title: 'The Fire-Breather at Cherbourg',
    body:
      'The French have brought a fire-breather to Cherbourg. The Admiralty wants a dragon to show itself off the mole and tempt the creature out over the squadron’s guns. It is asking you to bait a trap with a dragon, and the dragon may not come back.',
    asker: 'admiralty',
    difficulty: 4,
    stakes: 'dragon',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: true,
    success:
      'The fire-breather followed {dragon} out to sea like a bull after a terrier, and met three broadsides for its trouble. It will not fly this year, and the whole squadron saw whose dragon drew it.',
    failure:
      'The fire-breather was quicker off the cliffs than the Admiralty’s intelligence allowed. {dragon} ran for the squadron with the air alight behind, and the guns never bore.',
  },
  {
    id: 'fleet',
    title: 'A General Action',
    body:
      'The French are out of Brest, and the Channel Fleet wants every dragon that can be had over its line. This is a battle, with their heavyweights in it; two dragons are asked for, and either may be lost.',
    asker: 'admiralty',
    difficulty: 4,
    stakes: 'dragon',
    dragons: 2,
    minPower: 4,
    awayTurns: 3,
    notable: true,
    when: weight(4),
    success:
      'The French went back into Brest with two of the line the fewer. {dragon} kept their boarders off the flagship’s tops for three hours, and the Admiral’s despatch names the covert twice.',
    failure:
      'The French dragons broke through over the van, and the fleet drew off at dusk with nothing settled. What came home came on the third day, flying low and very slowly.',
  },
  {
    id: 'mails',
    title: 'The Irish Mails',
    body:
      'The Holyhead packet has been weatherbound for nine days, and Dublin Castle has had no orders from London in that time. The Admiralty wants the mailbags flown across. The Irish Sea is rough at this season, and it is a long way there and back.',
    asker: 'admiralty',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: false,
    success:
      'The bags were on the Castle steps by noon, and the Lord Lieutenant learnt that he had been at war with Sweden for a week. {dragon} was much admired in Dublin and has come home vain of it.',
    failure:
      'A north-westerly drove {dragon} down on Anglesey, where the mailbags waited out the gale in a barn beside the packet’s own. They arrived together, which was not the object.',
  },
  {
    id: 'surgeon',
    title: 'A Surgeon for the Squadron',
    body:
      'There is fever aboard the frigates off the Texel, and their surgeon is dead of it. The Admiralty wants a physician and a chest of bark set down on the flagship. The work is not dangerous in itself, but it is a long beat out in dirty weather.',
    asker: 'admiralty',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: false,
    success:
      'The physician was landed green and the bark dry, and the sick-list was halved within the week. The Commodore has written to the Admiralty that he had not known dragons were good for anything so useful.',
    failure:
      'Thick weather hid the squadron for two days, and by the time {dragon} found it the bark was sodden and the physician past caring. Both were delivered, late, and the Commodore has said as much.',
  },
  {
    id: 'prisoner',
    title: 'A Prisoner for the Tower',
    body:
      'A French officer of engineers, taken in a fishing-boat off Calais with his plans in his coat, is to be brought from Deal to London before his friends can arrange otherwise. He has given his parole, and the Admiralty does not believe in it.',
    asker: 'admiralty',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: true,
    when: unflown('A Prisoner for the Tower'),
    success:
      'The engineer was handed over at the Tower in good order, having tried the buckles of his harness only once. He complimented {dragon} on a smooth passage, and {dragon} was gracious about it.',
    failure:
      'The engineer slipped his straps over the Medway marshes and went into the reeds from thirty feet. He has not been found, and {dragon} wrenched a wing going down after him.',
  },
  {
    id: 'smugglers',
    title: 'A Question of Brandy',
    body:
      '{asker} has reason to think a cargo of French brandy will come ashore near Pevensey on Tuesday, and would be obliged if a dragon happened to be passing. Free-traders carry muskets, and have been known to use them on an officer.',
    asker: 'patron',
    difficulty: 2,
    stakes: 'officer',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: true,
    success:
      'The free-traders took one look at {dragon} and left sixty tubs on the shingle. {asker} has very generously undertaken to store them until the revenue can be found.',
    failure:
      'The free-traders had muskets, a lookout, and a great deal more nerve than anyone expected. The cargo went inland by pack-pony, and {asker} had already mentioned the brandy to several friends.',
  },
  {
    id: 'letter',
    title: 'A Letter That Cannot Wait',
    body:
      '{asker} has a letter for Edinburgh that must outrun the mail-coach by two clear days. There is a lawsuit in it, or an election, or possibly a horse; you are not told which, and the Corps’ regulations are not consulted.',
    asker: 'patron',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: false,
    success:
      'The letter was in Edinburgh while the mail was still changing horses at York. {asker} has the result that was wanted and is telling people that the Corps is a much underrated service.',
    failure:
      'Snow over the Cheviots kept {dragon} on the ground at Alnwick for two days, and the mail-coach won. {asker} has been very civil about it, which is worse.',
  },
  {
    id: 'guest',
    title: 'A Bishop for Yorkshire',
    body:
      '{asker} has promised a house-party in Yorkshire the company of an elderly bishop, who cannot face the roads. It is suggested that a dragon would be gentler, and that the bishop need not be told until the morning.',
    asker: 'patron',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    when: unflown('A Bishop for Yorkshire'),
    success:
      'The bishop was delivered in time for dinner and preached on Sunday upon the wings of the morning. {asker} is delighted, and {dragon} has been blessed, which it took as no more than its due.',
    failure:
      'The bishop would not be strapped in, and then would not be unstrapped, and was set down at last in a turnip field near Doncaster. {asker} has had a letter from the palace.',
  },
  {
    id: 'elopement',
    title: 'A Runaway Match',
    body:
      '{asker} is guardian to several young ladies of fortune, and one of them left for Gretna Green at four this morning with a half-pay captain of Marines. A post-chaise has nine hours’ start; a dragon, it is pointed out, does not stop to change horses.',
    asker: 'patron',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    when: unflown('A Runaway Match'),
    success:
      'The chaise was overtaken at Boroughbridge, the horses declining to go any further once {dragon} had landed in the road. The young lady has been restored to {asker}, in a temper.',
    failure:
      'They had changed to a hired gig at Stamford, and {dragon} followed the wrong carriage for sixty miles. The couple were married over the anvil by the time anyone knew better.',
  },
  {
    id: 'indiaman',
    title: 'An Indiaman Overdue',
    body:
      '{asker} has a great deal of money in a ship three weeks overdue from Bombay. A dragon is wanted to search the Western Approaches and, if the ship still swims, to see it home past the privateers.',
    asker: 'patron',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 2,
    notable: true,
    success:
      'The ship was found off Scilly under a jury foremast, with a privateer sniffing at its heels. {dragon} saw the privateer off and the Indiaman into Falmouth, and {asker} has sent the covert a chest of tea.',
    failure:
      '{dragon} quartered the Approaches for two days and found a great deal of sea. The Indiaman came in alone a week later, plundered, and {asker} wishes to know what the dragon was looking at.',
  },
  {
    id: 'privateer',
    title: 'A Private Quarrel',
    body:
      'A St Malo privateer has taken two cargoes in which {asker} had an interest, and a third sails on Friday. It is felt that a fighting dragon might be discouraging. The privateer mounts twelve guns, and an officer could be killed.',
    asker: 'patron',
    difficulty: 3,
    stakes: 'officer',
    dragons: 1,
    minPower: 2,
    awayTurns: 2,
    notable: true,
    when: fighter,
    success:
      'The privateer lost a mainmast to {dragon} off the Casquets and struck to a passing sloop. {asker} is satisfied, and the third cargo sailed unmolested.',
    failure:
      'The privateer was handled by a seaman, who kept the guns bearing and the tops full of marksmen. {dragon} was beaten off, and {asker}’s third cargo is now in St Malo.',
  },
  {
    id: 'strongbox',
    title: 'The Hamburg Box',
    body:
      '{asker} has a strongbox lying at a counting-house in Hamburg, and the French are three days from the city. A dragon is asked to fetch it out. The patrols on that coast are thick and shoot at officers first, and it is a long way to come home hurt.',
    asker: 'patron',
    difficulty: 3,
    stakes: 'officer',
    dragons: 1,
    minPower: 1,
    awayTurns: 3,
    notable: false,
    when: unflown('The Hamburg Box'),
    success:
      'The box came out of Hamburg a day ahead of the French and went straight into a bank vault, unopened. {asker} has not said what is in it, and has said thank you in a way that suggests a great deal.',
    failure:
      'The French were in Hamburg a day sooner than anyone reckoned, and the counting-house was shut and guarded. {dragon} came home empty across the North Sea with a patrol’s marks on both flanks.',
  },
  {
    id: 'wager',
    title: 'A Wager at Newmarket',
    body:
      '{asker} has laid five hundred guineas with a marquess that a dragon can carry a letter from Newmarket to York and back before a racehorse has run the Round Course twice. The dragon in the wager, it appears, is one of yours.',
    asker: 'patron',
    difficulty: 1,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    when: unflown('A Wager at Newmarket'),
    success:
      '{dragon} was back on the Heath with the York postmark before the horse had been rubbed down. {asker} is five hundred guineas the richer and has sent {dragon} an ox.',
    failure:
      'A headwind over the Fens, and the horse won by a quarter of an hour. The marquess has been insufferable, {asker} has paid, and {dragon} wishes it known that the horse had the easier course.',
  },
  {
    id: 'physician',
    title: 'A Physician in Haste',
    body:
      'A relation of {asker}’s lies dangerously ill in Shropshire, and the only man in England who understands the complaint is at this moment dining in Harley Street. A dragon is asked to bring the one to the other by morning.',
    asker: 'patron',
    difficulty: 2,
    stakes: 'wounds',
    dragons: 1,
    minPower: 1,
    awayTurns: 1,
    notable: false,
    success:
      'The physician was set down in Shropshire at four in the morning in full dinner-dress, and the patient is mending. {asker} does not forget a thing of that kind.',
    failure:
      'The physician would not go up at night, and then would not go up in rain, and was brought in at last by {dragon} a day late and in a temper. The patient has pulled through unaided, and {asker} draws no distinction.',
  },
]
