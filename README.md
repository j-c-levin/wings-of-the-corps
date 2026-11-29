# Wings of the Corps

A casual, turn-based game for a phone, set in the Aerial Corps of Naomi Novik's Temeraire novels. You command a small covert: one berth, a few officers and, at first, no dragon. You take the Admiralty's orders, keep powerful people on your side, win eggs at the list, and try to make your name before you are relieved of command. Nothing runs on a clock; every decision waits for you.

One mission is 30 to 40 turns and about twenty minutes. It is played in the browser and saved on the device after every decision.

## How to play

- Each turn brings one card: an event, an order, or a list. Answer it, read what came of it, and the next arrives.
- **Renown** is the goal. Reach 45 and the Admiralty gives you a larger covert. What is expected of you rises as you succeed; stay below it and you are relieved.
- **Orders** earn renown. The card shows the odds, what success pays, and what failure costs: a little renown, the dragon grounded for some turns, and on hard orders a chance of losing each officer aboard or the dragon itself. A captain who dies takes the dragon too, unless an officer is held beside it.
- Saying no is never free. Refusing the Admiralty costs renown; refusing a patron costs their regard.
- **People** stand with you from +3 to -3, always visible in "The people". Their standing says exactly what they will do.
- **The list** is where eggs are allotted. Put forward an officer, then spend standing, renown or coin to lift them over three rounds. If an egg is left when their turn comes, it hatches and the wing grows.
- The mission ends in promotion, in being relieved, or with no dragon left.

`?seed=31` in the address starts a particular mission. The title page changes the look of the desk (three themes).

## Commands

```
npm install
npm run dev          # play at http://localhost:5173
npm test             # the rules
npm run check        # svelte-check and tsc
npm run build        # static site in dist/
npm run sim -- 500   # play 500 missions with each bot and print the table
```

`npm run sim -- 500 1001` runs the hold-out seeds (1001 to 1500).

## Layout

```
src/game/           the rules: a pure, seeded core with no DOM
  balance.ts        every number
  state.ts          the mission state, standing, endings
  turn.ts           newMission, continueTurn, putForward
  events.ts         picking and resolving events
  orders.ts         offering, odds, accepting, resolving orders
  list.ts           the list scene, calls and what each figure will do
  effects.ts        applying an effect and previewing it
  index.ts          what the screens may import
src/game/content/   writing and data: cast, events, orders, the room's remarks
src/ui/             Svelte 5 screens; store.svelte.ts holds the state and the save
scripts/simulate.ts the bots and the table they print
tests/              vitest, rules only
docs/screens/       current screenshots of every screen
```

## Rules to keep

- The core is pure and seeded. Nothing in `src/game` touches the DOM, the clock or `Math.random`.
- The state is plain JSON. It is saved and reloaded as it is; when its meaning changes, raise `VERSION` in `balance.ts` and old saves are discarded.
- Every number lives in `balance.ts`.
- Anything shown to the player comes from the function that resolves it. Odds come from `orderOdds`, costs from `orderView`, a figure's behaviour at a list from `figureRead` and `callPreview`. The screens word and arrange; they do not calculate.
- No real time. Nothing happens unless the player decides something.
- Nobody you call on at a list acts by chance. Each does what their standing says, at the cost shown.
- After any change to `balance.ts` or the rules, run `npm run sim -- 500` and the hold-out, and keep these bands:

| Band | Target |
|---|---|
| steady wins | 40 to 60% |
| reckless wins | under 35%, clearly below steady |
| timid wins | under 30% |
| random wins | under 12% |
| sitter wins | 0% |
| courtier | below steady overall, ahead at lists |
| first list | 100% |
| steady wins an egg at list 2 / list 3 | 35 to 60% / 60 to 85% |
| steady median turns / winners' median | 28 to 38 / 30 to 38 |
| longest mission | 80 turns or fewer |
| steady relieved before turn 20 | under 6% |
| `ORDER_SHARE` | at most 0.5 |
| steady takes fair-or-worse orders | at least 1.5 a mission |
| steady takes grave orders | at least 0.4 a mission |
| steady bites (a failure that grounds, kills or loses) | at least 1.0 a mission |
| steady loses an officer or dragon | at least 25% of missions |
| reckless loses an officer or dragon | most missions |
| wins by turn 20 | near zero |
| delivered orders in a win | 8 to 12 |
| steady median purse at the end | under 20 |
| 20 to 30 coin prices affordable | about half the time |

## Further reading

- `docs/superpowers/specs/2026-11-28-turn-based-redesign-design.md`: what the game is meant to be.
- `docs/reference/temeraire-game-design-doc.md`: the owner's design document for the world and its systems.
