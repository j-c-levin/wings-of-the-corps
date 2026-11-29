# Wings of the Corps
### A Temeraire management game — design document

*Working title. A narrative-driven covert-management game for desktop and mobile, set in the Aerial Corps of Naomi Novik's Temeraire series. You are a commander building a dragon formation against an approaching war.*

---

## 1. The one-line pitch

You are a rising officer of the Aerial Corps, handed a single courier and a patron's goodwill, and given a finite stretch of peace to build a fighting wing before Napoleon's invasion arrives. You never fly. You **build** — acquiring eggs, developing officers, raising dragons, managing patrons, and choosing which missions to gamble on — and you live with what comes back from the battles you commit to.

The fantasy is not *command the dragon*. It is **build the institution and bear the consequences**: a Football Manager gaffer with a covert instead of a clubhouse, in a world where your best assets have opinions, your promotions make enemies, and the things you raise for fifteen hours can die in a battle you only see the aftermath of.

---

## 2. Who you are

The lore forces a clean identity. In Temeraire, a captain bonds **one** dragon for life — the dragon chooses at hatching, and the tie lasts as long as the human lives. So the player **cannot** be a captain in the bonded sense, or they'd be stuck with their first dragon forever and there'd be no wing to build.

That contradiction is the gift: **you are a commander, not a flyer.** A career officer of the Corps whose job is to build and run a covert. The dragons and their captains are your *characters* — bonded pairs you acquire, develop, and deploy. Your own progression is a separate track running underneath theirs.

**Optional origin (recommended, held in the back pocket):** you *begin* as the captain of that first courier — bonded, personal, yours — and an early wound or a ground-promotion bumps you into command (which happens in the books to captains who lose flying duty). Your courier stays yours, but now you build around it. It grounds "who you are" and doubles as the tutorial.

---

## 3. The core loop

The game runs on **Frostpunk's time-scrub**. You fast-forward through covert life — in 3D, dragons are fed, harness is mended, young dragons train, funerals are held — until an **event** or a **returning mission** snaps the game to real-time and asks you to decide something.

Every decision spends or earns one of three things:

- **Standing** — your institutional reputation; the master currency.
- **Relationships** — the state of your patrons, rivals, and officers.
- **Readiness** — the trained, healthy, *available* capacity of your wing.

That's the whole game. The Frostpunk framing is deliberate: the boredom-then-crisis rhythm of Temeraire's travelogue — weeks of dull sea, then fifteen minutes of a serpent — *is* the time-scrub interrupted by event cards. The pacing problem solves itself.

---

## 4. The three things that grow

Conflating these is the central design trap. Keep them separate.

1. **You** — rank and standing. The meta-progression. Unlocks **capacity** (how many dragons you may keep), **access** (which eggs you're allowed and how early), and **facilities** (hatchery, breeding grounds, training yards, pavilions).
2. **Dragons** — individual assets that age, train, bond, accumulate lasting and temporary wounds, and gain or lose contentment.
3. **Officers** — individual people who climb their *own* ranks (runner → ensign → midwingman → lieutenant → captain), gain experience, and carry loyalty and opinions.

The whole game is the interplay between these three, and specifically the way **(2) and (3) feed back into (1)'s unlocks and into each other.**

---

## 5. The ladder — how progression actually works

### The equity conversion ("a courier is a people factory")

Your first courier isn't just a small dragon. Its crew has slots for junior officers, and running its dispatches well levels those people up. That developed talent is your **equity**, and it converts three ways:

- **Access gating.** A heavyweight egg is useless without an officer senior enough to be trusted with it — the Corps won't hand a Regal Copper to a green captain. So the seasoned people you grew on the courier are precisely what *unlocks* your ability to go bigger. You can't buy your way up the weight classes; you must have **developed the personnel up**.
- **The harnessing pool.** When a new egg hatches, candidates are drawn from **your own** officers. The bold midwingman you raised on the courier becomes the one who bonds your second dragon. Good development literally grows the roster from the inside.
- **Standing.** Your courier's successes raise *your* reputation — the currency that buys the next rank, the next berth, the next egg allocation.

This is housing-ladder logic: develop the asset, realize the gain, leverage it into the next rung. And it can go **down** (see §11).

### The four rungs

**Rung 1 — The single berth.** One courier, one captain, a handful of crew. Low stakes, fast cycles. Light dispatches: messages, scouting, escort. Teaches the whole grammar — assign training, manage morale, send on a mission, read the cut-to-black aftermath — while quietly growing your first lieutenants. The war is a distant rumble.

**Rung 2 — The pairing.** Standing earned, the Admiralty grants a second egg. First harnessing ceremony, candidates drawn from people you developed. A light combat dragon (Grey Copper, Yellow Reaper). You learn to fight as a pair. The war clock becomes audible.

**Rung 3 — The formation.** You earn the right to *anchor* — a heavyweight berth opens. Heavies demand a senior captain and a large trained crew, so this rung pays out (or fails to pay out) your earlier personnel investment. A Longwing berth might open instead, and the female-captain constraint reshuffles your whole candidate pool — suddenly the talented woman you've been developing is your most precious asset. Breed composition becomes a real puzzle.

**Rung 4 — The covert.** Full formation, breeding program, exotic-egg quests over the horizon, a command staff under you. Then the war you've heard approaching for fifteen hours **arrives**, and you commit the wing you built — ready or not.

### Showing a rung was climbed

Ceremonial beats, not a ticking number. A sealed Admiralty dispatch. A promotion. An egg arriving in the hatchery with a visible timer. The harnessing day itself. Discrete, punctuating moments that *say* you've moved up — the way FM hands you a trophy cutscene rather than just incrementing a table.

---

## 6. The signature systems (the jewels)

### 6.1 The live hatching auction

Eggs are allocated by a real-time jostle of ranked officers competing for hatchery slots. Early game, you watch **helplessly** as better-connected officers bump your nobody down the list until the good dragons are claimed and only dregs (or nothing) remain. It's a slot machine you're not yet allowed to pull — and that's the point: it makes you *feel* your low standing instead of reading it off a stat.

- Stays visible and painful at **every** tier. Even late, with two of your own first lieutenants in the running, you're watching them jostle against rivals you've made over forty hours.
- Your **nemesis** (see §7) shows up here, bumping your candidate — so old grudges get paid at the auction, tying the rivalry track directly to progression.
- **Mobile read:** a vertical list, names sliding up and down their rank order in real time, eggs claimed top-down, your candidate highlighted. Tense *because* it's legible.

### 6.2 The insurance officer

A dragon, if its captain dies, is usually lost — it grieves too hard to serve (see §10). The exception: a dragon can form a **second attachment** to a high officer who has served alongside it constantly for years *without taking a dragon of their own*.

So every long-serving lieutenant becomes a question: **do I let them advance to their own dragon, or bench them as living insurance on an asset I can't afford to lose?** Their stalled career is a real cost — their morale, their resentment, the talent wasted — paid against catastrophic risk.

- The insurance officer slowly resents the bench. Surface this.
- The gut-punch version: you finally release them to their own egg *the season before* the captain dies. That's a story players tell each other.
- This is the insurance-vs-equity tension expressed **as a person**, rhyming with the patronage trade.

### 6.3 The relationship axis (symmetric)

Relationships run on a Blades-in-the-Dark-style track, and **both poles must be mechanically loud** — or players read relationships as pure downside and disengage.

**Negative direction:** favour → rival → nemesis → enemy (down to −3). A snubbed patron's mediocre son rejected, a benefactor crossed. Consequences compound: the nemesis bumps your candidates at the auction, warns enemies, withholds support.

**Positive direction (equally vivid):** the eternally-grateful patron who, *unprompted*, bumps your candidate **up** the auction, warns you off a trap mission, gifts an exotic egg, or sends coin in a lean season. The grateful patron should **surprise** you with gifts the way the nemesis surprises you with sabotage. Symmetry makes it a system, not a punishment meter.

**Patrons are a two-way street.** Some are gratitude-driven (helped once, loyal forever). Others are transactional (require regular tribute — a cut of prize money, missions run for their benefit — and quietly distance themselves from your failures). You learn which kind each is by dealing with them.

### 6.4 The harnessing ceremony (the tentpole)

A hatchling emerges and **chooses** its captain from the candidates you present. You can stack the deck, but the dragon has its own mind:

- A bold hatchling may spurn your safe veteran for a reckless midwingman.
- A snubbed or mishandled dragon can **refuse the harness entirely** and bolt for the breeding grounds — a roster catastrophe.
- You may order an **enforced harnessing** to improve the odds, but the dragon will carry low morale for a long time and be hard to train.

This is the repeatable, pure-canon moment where all your scheming meets a creature with its own will.

### 6.5 The simulation underneath

A light life-sim runs for *everyone* in the covert, mostly invisible. You learn of it only via one-line notifications (a ground apprentice promoted to junior wingman) — or when it creates a decision. The key surfaced consequence: when you hand a captaincy to a glamorous **outside recruit** instead of a home-grown officer, the bypassed officer's morale drops. That resentment is the cost of the talented-stranger shortcut, and it makes the loyalty-vs-quality trade bite every time.

---

## 7. The roster — breeds as ship-classes

British breeds run middleweight-or-smaller by nature; heavyweights and fire-breathers come from breeding programs and expensive foreign purchases. This canon fact **is** the economy: it justifies the exotic-egg quests and the heavyweight gating.

| Class | Breed | Weight | Role / Notes |
|---|---|---|---|
| **Courier** | Winchester | 2–3 t | Dispatch & harrying flank attacks. The starter dragon. |
| **Courier** | Greyling | ~5 t | Long-distance courier; can glide an hour between wingbeats. |
| **Light combat** | Grey Copper | 6–9 t | Cheap flank skirmisher; the affordable combat workhorse. |
| **Middle** | Yellow Reaper | ~12 t | The reliable backbone breed. |
| **Middle** | Malachite Reaper | ~12 t | Reaper cousin; prefers cold northern climates. |
| **Middle** | Anglewing | mid | Extra wing rib — unusual speed & sharp turns. |
| **Middle (elite)** | **Longwing** | ~mid | Downward acid attack; **female captains only**; often leads formations. Functions above its weight. |
| **Heavy** | Parnassian | ~18 t | Bottom of the heavy band; big claws. |
| **Heavy** | Chequered Nettle | <50 t | Spiked morning-star tail; more common than Regal. |
| **Heavy** | **Regal Copper** | up to 50 t | The apex anchor. Only 4–5 born a generation. |
| **Exotic** | Kazilik | ~heavy | Fire-breather. Reference price: ~½ million pounds an egg (~10× a Regal Copper). |
| **Exotic** | Celestial | ~20 t (large) | Divine-wind flagship; effectively unobtainable by normal means. |

**Design pillars from the roster:**
- Couriers are cheap (a goat a day), plentiful in work, and bring steady coin and reputation — the safe income engine.
- Heavyweights are gluttons (two cows a day), rare, and demand large senior crews — high cost, high payoff, gated behind personnel.
- The **Longwing female-captain rule** is the cleanest constraint-satisfaction hook: a Longwing egg landing in your hatchery reshuffles your entire candidate pool and folds the series' gender/prejudice themes in as a *mechanic*, not a lecture.
- A good formation wants the right **anchoring**: a heavy to hold the line, a Longwing for acid artillery, lighter dragons to flank and screen.

---

## 8. Crew & officer ranks

The Corps borrows the Navy's ladder with one swap — a midshipman is a **midwingman**:

> **Captain → 1st / 2nd / 3rd Lieutenant → Midwingman → Ensign → Cadet / Runner**

Captaincy is granted *solely* by harnessing a dragon. Precedence between captains follows the **dragons'** hierarchy — a teenager on a Winchester technically outranks a Regal Copper's first lieutenant, yet in the air dragons defer to the Regal Copper regardless. (A second drama axis for later: institutional rank vs. the dragons' own pecking order.)

**Crew splits in two:**
- **Flight crew** — fly during combat. Riflemen (your guns), bellmen ("below-men," lower rigging), topmen (led by the 3rd lieutenant), signal-ensign (flag signals).
- **Ground crew** — tend harness & equipment, ride in the belly-netting in transit, stay on the ground during engagements. Led by a ground-crew master; includes armorer, harness-master, leatherworker, gunner, harness-men, surgeon.

**Crew scale by class (manage officers, *show* the headcount):**
- **Courier:** 1–3 people. Captain plus a runner or two.
- **Middleweight:** ~a dozen flight officers.
- **Heavyweight:** tens of crew — 12–20 named flight officers plus a large ground contingent.

You actively manage **6–15 named officers** per big dragon; a much larger total headcount sits behind them for flavour and scale. Standing under a Regal Copper should *feel* like standing under a ship's company.

---

## 9. The economy

Three running currencies plus one special:

- **Feed** (≈ FTL's fuel) — dragons eat herds. Barren stretches and long deployments drain it; running dry craters morale. Couriers are cheap to feed, heavies ruinous.
- **Coin / supply** (≈ scrap) — repairs, hiring, gear, harness upgrades, tribute to transactional patrons.
- **Ordnance** — bombs, signal rockets, special shot for combat dragons.
- **Treasure** (special) — does **not** buy upgrades. It buys your dragon's **contentment**. A treasure-starved dragon flies worse or refuses orders. The rights theme as a maintenance cost.

**Prize money** is the reward spike from successful combat missions — the main way coin enters the system, and the lever transactional patrons reach for.

---

## 10. Battles, aftermath, grief & death

### The cut-to-black

You do **not** fight battles directly. You commit the wing; the engagement resolves off-screen; you read the aftermath. At best: wounds and a tally of lost ground crew. At worst: dragons gone for good.

**The cardinal rule that keeps losses fair:** *risk must be legible before you commit.* Every loss must be a verdict on your decision, not a mugging by dice. When a mission offer arrives you see a read on the danger — likely enemy strength, your wing's readiness, your captains' nerve, the weather over the crossing. Then *you* choose to send anyway, for the prize money, because a patron leaned on you, because the Admiralty left no choice. When the dragon doesn't return, it was **your gamble** that failed.

### Graduated severity

Most losses are small; total loss is rare and chosen-into.
- **Most dispatches:** wounds + dead ground crew (numbers tick; the scale impresses; recoverable).
- **Harder tier:** a named **officer** at risk.
- **Top tier** (pitched battles, deep exotic-egg quests): the only missions that can take a **dragon** outright.

The player titrates their own exposure — and the **war clock** (§12) is what forces them up the spectrum whether they're ready or not. Turtling can't save you.

### Grief is seen, not a mechanic

No grief stat. In the 3D covert during time-scrub, you *witness* it: crew tending a wounded dragon, a funeral, a dragon refusing to eat. Atmospheric, not systemic.

### Captain death → dragon loss

This **is** a mechanic, and it's the stakes engine. A dragon whose captain dies is likely **lost** — it grieves too hard to serve, may go feral or retire to the breeding grounds. The two exceptions:
- The captain had a **child** the dragon grew attached to, who can inherit the bond.
- An **insurance officer** (§6.2) had formed a second attachment.

Losing a captain therefore often means losing the (expensive) dragon too — unless you paid the insurance premium of a benched officer's halted career. The cascade also hits **relationships**: the patron whose mission killed the dragon reacts per their nature (grateful → guilt and tighter bond; transactional → distance and a dried-up prize pipeline), and the whole covert *watches* — spend lives cheaply and morale sours, and your best officers start requesting transfers out (the cruelest down-ladder: your own equity walking away).

---

## 11. Failure — overcommitment & the rising red line

The loss condition grows out of the game's own appetite rather than being bolted on.

**You are relieved of duty when your reputation falls below a rising expectation threshold — driven primarily by failed or abandoned promises.** Total wing loss is the rare catastrophic shortcut to the same end.

- Standing only **rises** by taking missions, but every accepted mission is a promise with a deadline, and your capacity is finite (dragons are away, healing, or training and can't be in two places). So you're always slightly overextended — that's the only way up — and the game is the tightrope between *enough yes to climb* and *too much yes to survive*.
- The **expectation bar rises as you succeed.** Early, nobody expects anything; a botched courier run is a shrug. Late, you're celebrated and a single broken promise is a scandal. Success makes you *more* fragile — honest, self-scaling difficulty with no rubber-banding.
- **Legibility, again:** when you accept a mission you must see what it costs against what you have — an **availability forecast** (who's free, who's committed, who returns when, in what state). The dread comes from understanding the squeeze, not being surprised by it.
- **The threshold is visible but fuzzy.** You see your reputation and feel the danger, but you don't get a precise "two more failures and you're out" counter. A known exact number turns the endgame into arithmetic; a felt-but-uncertain edge keeps the decisions agonizing and the tone right.

**Recovery, so it's never a death-spiral:** a **soft floor** — standing can crater but not below your substantive rank; you keep your covert and core, knocked to a rung, not off the ladder. And a loss should *open* roads as well as close them: a redemption mission, recovering a fallen dragon's line from the breeding grounds, a rival's misfortune reshuffling the queue back your way. The road back is its own story.

---

## 12. The war clock & the endgame

A **hybrid** structure:

- The **war clock** provides pressure and a deadline you can't outrun — it forces you up the risk spectrum and punishes turtling automatically. (FTL's "you can't dawdle" engine.)
- The **final stretch** is a sequence of authored, escalating war missions where the wing you built gets tested. (KoDP's authored finale.)

Late game, the Admiralty and patrons pile high-value war missions on faster than any wing can absorb, and *every refusal also costs standing*. You're squeezed from both sides — accept and risk failing to deliver, or decline and bleed reputation — while the red line creeps up to meet you. The climax isn't a boss fight: it's the moment demands exceed any possible capacity and you must **choose which fires to let burn**. Whether you survive is a referendum on how well you built. A deep bench lets you absorb more simultaneous demands — which is exactly what all the earlier laddering was *for*. The failure condition retroactively justifies the entire progression.

---

## 13. Open questions / dials still to set

1. **War clock — fixed or fuzzy?** A visible date from turn one (maximum dread and planning, FTL-like) vs. a rising pressure with an uncertain hour (more naturalistic, harder to game, more Temeraire in tone). *Current lean: fuzzy, matching the red-line philosophy.*
2. **Origin framing** — commit to the "start as the courier's captain, get grounded into command" tutorial, or open cold as an established junior commander?
3. **Breeding depth** — how deep does the home-covert cross-breeding genetics game go between runs? A light trait-lottery, or a real puzzle?
4. **Run length & structure** — single long campaign to the invasion, or roguelike-ish repeatable runs with a persistent home-covert meta-layer?
5. **How much of the dragons' own pecking-order hierarchy** (vs. institutional rank) becomes a managed system rather than flavour?

---

## 14. Platform note

Reads cleanly on mobile because the whole thing is portraits, event cards, rosters, and text over a 3D covert backdrop — no rendering forty dragons over a battlefield. Core screens: the time-scrub covert view; the event/decision card; the roster (dragons + officers); the availability forecast; the mission board; and the live hatching auction. Everything thumb-reachable; the pause/decision moment always under the thumb.

---

*End of document. Built from the spitball sessions — identity, the three-track ladder, the auction / insurance-officer / relationship jewels, the Frostpunk loop, the canon roster and crew structure, and the overcommitment failure condition. The five open dials in §13 are the next things to lock.*
