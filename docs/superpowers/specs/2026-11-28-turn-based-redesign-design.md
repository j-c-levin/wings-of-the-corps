# Wings of the Corps — redesign

**Date:** 2026-11-29
**Status:** Approved 2026-11-29. Replaces both specs of 2026-07-11. The existing game is
not a starting point; nothing in it needs to survive.

The source for the world and its systems is the owner's design document
(`temeraire-game-design-doc.md`, the "vision doc"). This document says what the first
playable game is. Lines marked **(call)** are the writer's decisions, not the owner's.

## The experience

A casual, pick-up Temeraire game. You command a small covert and make a name for
yourself. It should feel like this:

- You start small: one captain, one dragon, a few crew, and nobody knows your name.
- You are always a little overstretched and always owing someone.
- You risk your dragons and the lives of your people, knowingly, for advancement.
- You play politics: whose dinner you attend, whom you speak for, whom you help, who
  helps you, what you give in return, what you are willing to lose.
- Winning a dragon is a real event, wanted at almost any cost.
- Nothing hurries you. Every decision waits. Time is only a backdrop.

## A mission

The game is played as a **mission**: one scenario with a start, a goal, and an end in
success or failure. Only the first mission is being built. Later missions, if this one
is fun, start you in a bigger covert with bigger goals.

**The first mission**
- *Start:* the single berth. It opens with the scripted first list, which cannot be
  lost: you are pushed down the pile and out of contention, then call on what little you
  have and take the last remaining Winchester.
- *Goal:* raise your renown far enough that the Admiralty gives you a bigger covert.
- *Failure:* you are relieved of command, because your renown has fallen below what is
  now expected of you, mostly through broken promises. Losing every dragon is the rare,
  chosen-into route to the same end.

There is no invasion and no war clock.

## How you play

The game is a run of **events**, one at a time. Each shows a situation and asks for a
decision. You answer it, see what came of it, and the next arrives.

**Renown** is the goal. It rises by taking on orders and delivering them. Every order
accepted is a promise, and a wing cannot be in two places, so climbing means being
slightly overcommitted. What is expected of you rises as you succeed, so a failure that
was a shrug early on is a scandal later.

**Orders** are how renown is earned. Before you commit you see the danger plainly. The
flight happens out of sight and you read the aftermath. Most orders risk wounds, harder
ones a named officer, and only orders marked as such can cost a dragon. A dragon whose
captain dies is lost with them, unless an officer has been kept beside it for that
purpose at the cost of their own career.

**Dragons are the means.** More dragons, and better ones, let you say yes to more and
bigger orders. Officers grow by flying, and the people you grow are your candidates for
the next egg.

**People** are the politics. Each powerful figure stands with you somewhere on a scale
that is always visible, and their standing tells you exactly what they will do:

| Standing | What they do |
|---|---|
| +3 | Ride or die. There for you no matter what. |
| +2 | Help in material ways. Can be called on regularly; they are deeply in your debt. |
| +1 | Will speak up for you: a little support. Called on too often, they slip to 0. |
| 0 | Owe you nothing and give you nothing. |
| −1 | Hostile. |
| −2 | Go out of their way to see you disappointed. |
| −3 | Will spite you even when it does them no good. |

Events between orders move people along this scale: dinners, favours asked and granted,
relatives taken on, promises kept or broken, slights. Pleasing one person is often
noticed by another.

## The list

Eggs are allocated at a **list**. You always know how many turns away the next one is
and which breeds are expected. When it arrives it is a self-contained scene, played
from start to finish, and then the game moves on.

- You put forward one of your officers. Candidates open in order of their own record
  and their commander's renown.
- Others climb past yours. People hostile to you act as their standing says they will.
- You choose whom to call on. There is no chance in it: each person does what their
  standing says, and you can see what calling on them will cost. The tension is in what
  you decide to spend.
- Eggs are taken from the top down. If one is left when your candidate's turn comes,
  it is yours. Then it hatches, and the hatchling takes its captain.

Lists after the first are not scripted: the field of rivals and the eggs on offer
differ each time.

The list is also where progress shows. At first it is hard to get anything and the aim
is to scrape last place. As your renown and your aviators' records grow, you stop
fighting for any egg and start fighting for a particular breed, because you know what
it would add to your wing.

## Calls to check

- One event is one turn. An order keeps its dragon away for a turn or more, and wounds
  take turns to mend, so a dragon can be unavailable when the next order comes. When
  you are offered an order you see who is free and who is due back when. **(call)**
- A promise is broken when an accepted order fails or cannot be flown. **(call)**
- Saying no is never free. Refusing an order costs you with whoever asked: renown if it
  was the Admiralty, a step down the scale if it was a patron. What is expected of you
  also creeps up slowly through the mission whatever you do, so sitting still ends in
  being relieved. **(call)**
- What you spend at the list is standing, as the scale describes: a +1 called on too
  often slips to 0, a +2 or +3 can be called on freely. There is no separate ledger of
  debts; what people want in return reaches you as events. **(call)**
- In the first mission the wing can grow to three dragons, and the eggs on offer run
  from couriers to middleweights (Winchester, Greyling, Grey Copper, Yellow Reaper).
  Longwings and heavyweights belong to later missions. **(call)**
- Every choice is made inside an event: who flies an order, whom you put forward for
  an egg, whether an officer is held back beside a dragon. The roster and the people
  can be looked at any time but not acted on directly. **(call)**
- The mission opens with the scripted list, so you begin with no dragon and have one
  within minutes. **(call)**
- A mission is 30–40 events and 15–25 minutes, with two or three lists after the
  scripted one. **(call)**
- You answer the events that come; you do not pick from a menu of actions. **(call)**
- There is no buying of feed or supplies. One purse of coin exists for prize money, a
  patron's cut, and a dragon's share of treasure, and it only ever appears inside
  events. **(call)**
- Six to eight named figures on the standing scale, including one or two rival
  commanders whose candidates appear at every list. **(call)**
- The hatchling normally takes your candidate. A refusal is a rare event, not a
  routine roll. **(call)**

## Look

The visual direction is the owner's to choose. The first piece of work after approval
is mockups of the main screen and the list in two or three directions for the owner to
pick from. Phone-first, portrait, one thumb.

## How it is built

- A clean rebuild in the same repository; the old game is deleted.
- Svelte, TypeScript, Vite; static, client-side, saved in the browser.
- The rules run as a seeded, deterministic core separate from the screens, so a
  headless script can play thousands of missions to tune them.
- Any danger shown before an order is the same calculation that decides it.

## Approaches considered

1. **Clean rebuild around events, people and the list (chosen).** The owner has said
   nothing built before is sacred, and the old engine exists to simulate a clock the
   game no longer has.
2. **Rework the existing game** so its clock skips between decisions. Rejected: it
   keeps feed, timers and the invasion as machinery to work around.
3. **A pure two-choice card game with meters.** Rejected: it loses the named dragons
   and officers, which are what the player is building.

## Left to the builder

- All numbers, tuned with the headless script so that the first mission is winnable
  but often lost, and no single way of playing always wins.
- The names and characters of people, officers and dragons, and all event writing, in
  the manner of the books. Names of screens and systems are the owner's to choose.
- How many events are written for the first playable, provided a mission can be played
  twice without feeling repeated.
- The data and code structure.
