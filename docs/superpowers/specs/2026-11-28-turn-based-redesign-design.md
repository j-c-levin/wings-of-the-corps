# Wings of the Corps — turn-based redesign

**Date:** 2026-11-28
**Status:** Draft for approval. Replaces the prototype spec and the one-screen spec of
2026-07-11. Nothing in the existing game is to be preserved for its own sake.

Lines marked **(call)** are decisions made by the writer, not by the owner. They are the
ones to check.

---

## 1. Intent

The first prototype proved the systems but played as a clock to be managed: timers,
speed buttons, feed to buy, and few real decisions. The owner wants the opposite
experience, in their words:

- starting as a small covert, responsible for one captain and one dragon, and building
  out from there
- trying to win promotions and harnessings
- taking risks with your dragons and the lives of your people
- politics and intrigue: whose dinner parties you go to, whom you speak for, whom you
  help, who helps you, what you give in return, what you are willing to lose

Getting a dragon is a big deal, wanted at almost any cost. Every decision outside the
list is weighed as: how does this help or hurt my next chance to harness a dragon,
against what I want right now.

## 2. Goals, non-goals, anti-goals

**Goals**
- Every turn is a decision with a real cost. No turn is upkeep.
- The next list is always in view and every choice can be read against it.
- The list is a tense, self-contained set piece whose outcome the player can trace back
  to their own earlier choices.
- People remember. Favours, slights and promises come back.
- A run tells the story of a covert growing from one dragon to a formation, then being
  tested by the invasion.
- It looks and feels like a made thing, not an admin panel (visual direction is settled
  separately, see §11).

**Non-goals**
- Real time of any kind: timers, speed controls, expiring offers.
- Buying consumables. Feed and treasure as stockpiles are gone.
- 3D, breeding, between-run meta progression, save migration from the old game.
- Showing battles. Missions still cut to black and report an aftermath.

**Anti-goals** (failure even if it works)
- A dominant strategy: one kind of option that is always right.
- Choices with no cost, or events that are only an acknowledgement button.
- A list that feels like dice, or that is won or lost regardless of the chapter before it.
- Losses the player could not have seen coming.

## 3. Shape of a run

A run is a sequence of **turns**. One turn is one event: it is shown, the player
chooses, the result is shown, the next turn begins. Nothing happens while the player
thinks. Time is flavour only: a season label that turns over with the chapters.

The run is divided into **chapters**, each ending in a **list** (the egg allocation).
The number of turns until the next list is always on screen.

| Chapter | Turns | Ends with | You hold afterwards |
|---|---|---|---|
| Opening | 2–3 | Scripted first list | One courier, one captain |
| The single berth | ~12 | Second list (randomised) | Up to two dragons |
| The pairing | ~12 | Third list (randomised) | Up to three dragons |
| The formation | ~12 | Fourth list (randomised) | Up to four dragons |
| The invasion | ~10 | Epilogue | Whatever survives |

About 50 turns and four lists, 25–35 minutes. **(call)**

**Opening.** The sponsorship choice (three candidates, two patrons, no clean option)
followed by the scripted first list, as the owner described it: you are forced down the
pile, out of contention, then call on what little you have and take the last remaining
Winchester. It cannot be lost and teaches the list.

**Endings.**
- *Survived the invasion*: an epilogue that gives a verdict on each dragon, officer and
  patron, plus a score.
- *Wing destroyed*: your last dragon is lost, at any point in the run. Dragons are only
  lost through risks flagged as such beforehand, so this is always chosen into.
  **(call, open question for the owner: the alternative is to play on without a dragon
  until the next list.)**
- *Relieved of command*: standing collapses to nothing. Rare, and only after repeated
  broken promises. **(call)**

## 4. What the game tracks

**You**
- *Standing*: your reputation with the Admiralty. It rises by delivering on orders and
  falls by failing or refusing them. It is part of every candidate's starting position
  on a list.
- *Coin*: one currency. Each dragon has an upkeep taken automatically every turn,
  heavier breeds costing far more. Coin is also spent in events: a dragon's share of a
  prize, a patron's cut, a gift, a bribe, a crew's pay. If upkeep cannot be paid the
  dragons' contentment falls and an event forces the question.
- *Promises*: a visible ledger of what you have promised, to whom, and when it falls due.

**The cast** — about ten named people **(call)**: three or four patrons, two or three
rival commanders, one or two Admiralty figures. Each has:
- a disposition toward you, from −3 to +3
- favours they owe you and favours you owe them
- a nature (grateful, transactional, proud, and so on) that decides how they react
- interests: a relative among the officers, a cause, an enemy elsewhere in the cast
- a memory: short lines recording what you did to or for them

Members of the cast have feelings about each other, so pleasing one is noticed by
another. Rival commanders are persistent: the same faces, with their own candidates, at
every list. They can be helped (they then owe you) or undercut.

**Officers** — five at the start, more with each dragon. Each has rank, skill, nerve,
gender, loyalty, an ambition, any ties to the cast, and a **record**: the notable things
they have done. The record is what speaks for them at a list.

Loyalty has consequences: a resentful officer asks to transfer, talks to a rival, or
refuses a posting.

**Dragons** — breed, captain, condition (fit, wounded, gravely wounded), contentment,
and a temper revealed at hatching. A dragon whose captain dies is lost unless an officer
has been kept beside it as insurance.

## 5. Events

Each turn the game chooses one event:
1. a follow-up that has fallen due (queued by an earlier choice), otherwise
2. a draw from the deck, weighted by category and filtered by what is true right now.

The player does not choose which event to face, only how to answer it. **(call)**
Options that depend on something the player holds (a favour, coin, a free dragon) are
shown but unavailable when it is missing, so the player sees what they could have done.

**Categories**

- **Orders.** A mission. The card shows the task, who asks, the reward, and an honest
  risk read. The player chooses which dragon goes, whether to put an extra officer
  aboard to build their record (and risk their life), or declines. A mission takes one
  to three turns; the dragon is away for them; the aftermath arrives as its own event.
  Severity is graduated: most missions risk wounds, harder ones a named officer, and
  only missions flagged as such can lose a dragon.
- **Society.** Invitations, dinners, hunts, levees. Often two clash and attending one is
  seen by the other host. Conversations at them offer introductions, gossip about the
  coming list, and requests.
- **Favours.** Someone asks something of you: speak for a nephew at a board, take a
  useless relative as an ensign, carry a private letter on a Corps courier, lend a
  dragon. Or you are offered the chance to ask something of them.
- **The covert.** Your own people and dragons: a lieutenant who wants their own dragon,
  an officer passed over, the insurance question, a dragon that wants its share, a
  funeral, a quarrel between captains.
- **Consequences.** Follow-ups to earlier choices. A promise falls due. A snubbed host
  speaks. A favour is called in at a bad moment.

**Rules for every event**
- At least two options, each costing something different. Reports with no decision are
  shown as part of the previous turn's result, not as a turn.
- The player sees who will be pleased or offended when that is knowable in the fiction.
  Hidden consequences are allowed only where a character is deliberately concealing
  something, and are explained when they land.
- Events are authored as templates with slots filled from the current cast, officers and
  dragons, so the same template reads differently between runs.

**Volume.** About 90 templates for the first full build **(call)**: roughly 20 orders,
20 society, 20 favours, 20 covert, 10 invasion. Follow-ups are written with the event
that queues them.

## 6. The case

A panel always one tap away shows the next list as currently understood:
- turns remaining
- your likely candidate and their record
- what is known or rumoured about the eggs and the field (learned through events)
- who is expected to speak for you, who against, and who is uncertain
- a fuzzy read of where you would open ("mid-table", "near the foot")

This is what lets every decision be weighed against the list.

## 7. The list

A self-contained scene. It begins when the countdown reaches zero, plays to the end in
one sitting, and the game moves on.

**The turn before.** An event asks whom you put forward. Options are your eligible
officers, each with a different cost: the best record, a patron's relative, or the
officer you would rather keep as insurance. Some eggs constrain it (a Longwing takes
only a female captain).

**The field.** Six to nine candidates: yours, each rival commander's, and outsiders.
Two to four eggs of stated breeds. Both vary by run and chapter. Surprises are possible,
such as a late entry with a powerful backer.

**Opening order.** Set by each candidate's record and their commander's standing, with
a little variation. A lieutenant with real achievements opens high without help.

**Rounds.** Four rounds **(call)**. In each:
1. *The room moves.* Voices speak for other candidates and against yours, one at a time,
   each named with its reason. Friends at high disposition may speak for you unasked.
   An enemy may strike unasked.
2. *Your move.* One of:
   - call on someone: shown with how likely they are to speak (certain, likely,
     doubtful) and what they will want afterwards. They may speak, stay silent, or, if
     you have wronged them, speak against you.
   - speak yourself, spending standing
   - make a promise to someone in the room: help now, a debt in the ledger later
   - hold

**The claim.** Eggs are taken from the top down. If your turn comes you choose among
what is left. If the eggs run out first you leave with nothing.

**The hatching.** The breed was all you knew. The hatchling's temper is revealed and it
usually takes the candidate. Sometimes it balks, and you choose: enforce the harness
(a resentful dragon for a long time), present a second officer, or let it go. **(call)**

**How hard it is, and how that changes.** The difficulty of the list is the player's
progression made visible (owner's direction):
- The first list is guaranteed, because the game cannot work without it.
- Early on it is hard to get anything. The second list is a scrape for last place, and
  walking away with nothing is a common result even for a player who tried.
- As your own reputation and the records of your aviators grow, getting *something*
  becomes reliable, and the aim shifts to getting a *specific* egg. You fight for the
  top of the list not because the top is best in itself but because you know which
  breed is coming and what it would bring to your formation.

Working bands for a player who built a case through the chapter **(call)**: an egg of
any kind at the second list about half the time, at the third about three times in
four, at the fourth nearly always; the egg they were aiming for at the fourth list
about half the time. A player who neglected their case does markedly worse at each.

A candidate passed over carries sympathy into the next list, so a loss opens a road
back. A chapter that follows a lost list is played with the dragons you already have.

**Why the breed matters.** Breeds fill different roles in a formation (courier, flank
skirmisher, backbone, acid artillery, heavy anchor), larger orders ask for particular
roles, and upkeep differs sharply. The eggs expected at the next list are learned ahead
of time through events and shown in the case, so the player can plan for one.

**Legibility.** Every movement on the list names who caused it and why. After the list,
a short account ties the result to the chapter: who spoke, who stayed silent, and what
that traced back to.

## 8. Growth

Each new dragon changes the scale of the game:
- more officers, with their own ambitions and grievances
- higher upkeep, so coin decisions sharpen
- orders that need a pair or a formation, with greater risk and reward
- more of the cast takes notice of you: some people and events appear only at higher
  rungs

## 9. The invasion

The last chapter. Each invasion turn is one event presenting two or three orders at
once, more than the wing can meet. The player assigns the dragons they have free and
the rest go unanswered. **(call)**

- An order answered and won raises standing; one answered and lost costs dragons,
  officers and some standing.
- An order left unanswered costs standing, sized so that refusing everything ends in
  being relieved of command before the chapter is out. Keeping the wing safe by
  declining is not a way to survive. **(call)**
- Favours and promises held through the run can be spent here: a rival's dragon covers
  an order, a patron shields you from one refusal.

Surviving means still being in command with at least one dragon when the chapter ends.
The epilogue then scores what remains and how many orders were met.

## 10. Balance

A headless harness plays seeded runs with several simple strategies (the courtier, the
fighter, the miser, the balanced player) and reports, per strategy:
- eggs won at each list and dragons held entering the invasion
- survival rate
- how often each option of each event is chosen and how it correlates with winning
- run length in turns

Targets **(call)**: every strategy survives between 30% and 70% of runs; no strategy
dominates; no event has an option that is chosen almost always or almost never by
winning runs; list outcomes match the bands in §7, including the rise from list to list.

## 11. Look and feel

The visual direction is the owner's to choose and is not fixed here. Mockups of the desk
and the list in two or three directions are the first piece of work after this design
is approved, and the owner picks one. The engine, the list logic and the balance
harness are built while that is decided; no screen is built before the direction is
chosen, and there is no throwaway interface. **(call)** What is fixed:
- phone-first portrait, one thumb
- three screens: the desk (the current event, with the case, the wing, the people and
  the ledger each one tap away), the list, and the epilogue
- no clock controls anywhere
- movement on the list is animated so the eye can follow who moved and why

## 12. Constraints and architecture

- Rebuilt from clean in the same repository. The old sim and UI are deleted; git history
  keeps them.
- Svelte 5, TypeScript, Vite, static client-side build, saves in localStorage.
- The game is a pure, seeded, deterministic state machine with no DOM access, and its
  state stays JSON-serialisable. Same seed and same choices give the same run.
- Any odds shown to the player (mission risk, likelihood that someone speaks) come from
  the same function that resolves them.
- Every tuning number lives in one balance file. Event text and data live apart from
  the engine so content can grow without touching logic.
- Tests cover the engine, the list, and the opening's guarantee that the first list
  cannot be lost.

## 13. Approaches considered

1. **Clean rebuild as a turn-based event game (chosen).** The engine becomes "pick an
   event, apply a choice", the list becomes a round-based scene, and the content is a
   deck of authored templates. Chosen because the owner wants time removed, the list as
   a set piece, and nothing kept for its own sake; the old tick engine exists to
   simulate a clock that no longer matters.
2. **Retrofit the existing tick engine** so the clock jumps to the next decision.
   Quicker, but it keeps feed, timers and offer windows as machinery to work around, and
   the result would still be thin on decisions.
3. **A pure binary card game with four meters**, after Reigns. Rejected: it dissolves
   the roster of named dragons and officers, which is the thing being built.

## 14. Left to the builder

- The data shape of state, events and effects.
- The event-selection weights and pacing rules, within the targets in §10.
- The exact numbers for standing, coin, upkeep, risk and list movement.
- Names and biographies of the cast, officers and dragons, and all event prose, in the
  period voice of the existing game. The names of screens and systems ("the list", "the
  case", "the desk" are working labels) are the owner's to choose.
- Order of work, provided the opening and one full chapter with a randomised list are
  playable before the rest of the content is written.
