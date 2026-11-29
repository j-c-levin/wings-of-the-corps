<script lang="ts">
  import { tick, untrack } from 'svelte'
  import { flip } from 'svelte/animate'
  import {
    BREED_NAMES,
    callPreview,
    giftPreview,
    holdPreview,
    listAdvance,
    listCall,
    listClaim,
    listGift,
    listHold,
    listSpeak,
    listStanding,
    speakPreview,
    type Breed,
    type GameState,
    type ListMove,
  } from '../game'
  import BreedMark from './BreedMark.svelte'
  import BreedNote from './BreedNote.svelte'
  import Hatching from './Hatching.svelte'
  import Seal from './Seal.svelte'
  import Standing from './Standing.svelte'
  import { game } from './store.svelte'
  import { minus, ms, signed, still } from './words'

  let { s }: { s: GameState } = $props()

  const FIRST_PAUSE = 900
  const PAUSE = 1900

  let l = $derived(s.list!)
  let standing = $derived(listStanding(s))
  let you = $derived(l.candidates.find((c) => c.isPlayer)!)
  let last = $derived(l.moves.at(-1))
  let round = $derived(l.moves.filter((m) => m.round === l.round))
  let moved = $derived(l.stage === 'room' || l.stage === 'player' ? last : undefined)

  let boardSeen = $state(false)
  let ownAt = $state<number | null>(null)
  let own = $derived(ownAt !== null ? l.moves[ownAt] : undefined)
  let ownShown = $derived(own && (l.stage === 'claim' || l.stage === 'hatch' || l.stage === 'done' || own.round === l.round - 1) ? own : undefined)

  let calls = $derived(s.figures.map((f) => ({ f, p: callPreview(s, f.id) })))
  let open = $derived(calls.filter((c) => c.p.available))
  let shut = $derived(calls.filter((c) => !c.p.available))
  let speak = $derived(speakPreview(s))
  let gift = $derived(giftPreview(s))
  let hold = $derived(holdPreview(s))
  let choices = $derived([...new Set(standing.eggsLeft)])
  let hatchling = $derived(s.dragons.find((d) => d.captainId === you.id))

  function eggStates(eggs: Breed[], left: Breed[]) {
    const pool = [...left]
    return eggs.map((breed) => {
      const i = pool.indexOf(breed)
      if (i >= 0) pool.splice(i, 1)
      return { breed, taken: i < 0 }
    })
  }
  let eggs = $derived(eggStates(l.eggs, standing.eggsLeft))

  const nameOf = (id: string) => l.candidates.find((c) => c.id === id)?.name ?? ''
  const act = (fn: (g: GameState) => void) => game.act(fn)
  const outcome = (m: ListMove) => `${nameOf(m.candidateId)} ${m.delta < 0 ? 'falls' : 'rises'} by ${Math.abs(m.delta)}`

  const asked = (note: string, have: string) => (/^(Costs|Needs) /.test(note) ? `${note}; ${have}` : note)

  function hearAll(g: GameState) {
    while (g.list?.stage === 'room' && g.list.pending.length) listAdvance(g)
  }

  function toHatching() {
    boardSeen = true
    window.scrollTo(0, 0)
    void tick().then(() => document.querySelector<HTMLElement>('[data-head]')?.focus({ preventScroll: true }))
  }

  function claim(breed: Breed) {
    boardSeen = true
    act((g) => listClaim(g, breed))
  }

  function leave(g: GameState) {
    listAdvance(g)
    if (g.list?.stage === 'done') listAdvance(g)
  }

  function mine(fn: (g: GameState) => void) {
    ownAt = l.moves.length
    act(fn)
  }

  function keepSilent() {
    ownAt = null
    act(listHold)
  }

  let said = $derived(ownShown ? [ownShown, ...round] : round)
  let voiced = $derived(said.at(-1))
  let earlier = $derived(said.slice(0, -1))
  let waiting = $derived(l.stage === 'room' ? l.pending.length : 0)
  let heard = $derived(round.length)

  $effect(() => {
    if (waiting === 0) return
    if (still()) return untrack(() => act(hearAll))
    const t = setTimeout(() => act(listAdvance), heard === 0 ? FIRST_PAUSE : PAUSE)
    return () => clearTimeout(t)
  })

  let spoken = $derived(
    l.stage === 'room' || l.stage === 'player'
      ? last
        ? `${last.who}: ${outcome(last)}. ${you.name} stands ${standing.position} of ${l.candidates.length}.`
        : ''
      : l.stage === 'done' || l.stage === 'hatch'
        ? l.won
          ? `${you.name} took the ${BREED_NAMES[l.won]}.`
          : `The eggs were gone before ${you.name}’s turn came.`
        : '',
  )
</script>

{#snippet wedge(down: boolean)}
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
    <path d={down ? 'M6 11L1 1.500h10Z' : 'M6 1l5 9.500H1Z'} />
  </svg>
{/snippet}

{#snippet remark(m: ListMove)}
  <li class:down={m.delta < 0} class:yours={m.candidateId === you.id}>
    <p class="who-says">
      <b>{m.who}</b>
      <span class="effect" class:down={m.delta < 0}>{@render wedge(m.delta < 0)}{outcome(m)}</span>
    </p>
    <p class="line">{m.text}</p>
  </li>
{/snippet}

<div class="column list">
  <Standing {s} compact />
  <p class="sr" aria-live="polite">{spoken}</p>

  {#if l.stage === 'hatch' && hatchling && boardSeen}
    <div class="arrive block">
      <Hatching dragon={hatchling} captain={you.name} onward={() => act(leave)} />
    </div>
  {:else}
    <article class="paper card official board" class:won={l.won}>
      <h1 class="caps">The Allotment of Eggs, list no. {l.number}</h1>
      <hr class="rule" />

      <ul class="eggs" aria-label="Eggs on offer">
        {#each eggs as e, i (i)}
          <li class:taken={e.taken}>
            <BreedMark breed={e.breed} egg size={26} />
            <span>{BREED_NAMES[e.breed]}{#if e.taken}<span class="sr">, taken</span>{/if}</span>
          </li>
        {/each}
      </ul>

      <p class="where" class:reach={standing.inReach}>
        {#if l.stage === 'done' || l.stage === 'hatch'}
          {l.won ? `${you.name} took the ${BREED_NAMES[l.won]}.` : `The eggs were gone before ${you.name}’s turn came.`}
        {:else}
          <b>{you.name}</b> stands {standing.position} of {l.candidates.length}:
          <b>{standing.inReach ? 'an egg is in reach' : 'no egg is in reach'}</b>.
        {/if}
      </p>

      <ol class="field">
        {#each l.candidates as c, i (c.id)}
          <li
            class="row"
            class:mine={c.isPlayer}
            class:cut={l.stage !== 'done' && l.stage !== 'hatch' && i === standing.rowsInReach - 1 && i < l.candidates.length - 1}
            class:stirred={moved?.candidateId === c.id}
            animate:flip={{ duration: ms(520) }}
          >
            <span class="place num">{i + 1}</span>
            <span class="who">
              <b>{c.name}</b>
              {#if c.claimed}
                <span class="claimed"><BreedMark breed={c.claimed} egg size={18} />Took the {BREED_NAMES[c.claimed]}</span>
              {:else}
                <small>{c.isPlayer ? 'Your candidate' : `Backed by ${c.backer}`}</small>
              {/if}
            </span>
            {#if moved?.candidateId === c.id && !c.claimed}
              {#key l.moves.length}
                <span class="delta" class:down={moved.delta < 0}>{@render wedge(moved.delta < 0)}{signed(moved.delta)}</span>
                <span class="wash" class:down={moved.delta < 0} aria-hidden="true"></span>
              {/key}
            {/if}
            <span class="score num" aria-label="standing {minus(c.score)}">{minus(c.score)}</span>
            {#if c.isPlayer}
              <span class="pin"><Seal size={22} /></span>
            {/if}
          </li>
        {/each}
      </ol>
    </article>

    {#if l.stage === 'room'}
      <section class="paper card room">
        <h2 class="caps head" tabindex="-1" data-head>The room, round {l.round} of {l.rounds}</h2>
        {#key l.moves.length}
          <div class="voice">
            {#if voiced}
              <p class="speaker">
                <b class="display">{voiced.who}</b>
                <span class="effect" class:down={voiced.delta < 0}>{@render wedge(voiced.delta < 0)}{outcome(voiced)}</span>
              </p>
              <p class="line">{voiced.text}</p>
            {:else if l.round === 1}
              <p class="opening">{l.account[0]}</p>
            {:else}
              <p class="opening">Round {l.round} begins.</p>
            {/if}
          </div>
        {/key}
        <button class="btn" class:quiet={waiting > 0} onclick={() => act(waiting ? hearAll : listAdvance)}>
          {#if waiting}
            Skip ahead <span class="left">{waiting} still to speak</span>
          {:else}
            The room looks to you
          {/if}
        </button>
        {#if earlier.length}
          <p class="caps head earlier">Earlier this round</p>
          <ol class="log">
            {#each earlier as m, i (i)}
              {@render remark(m)}
            {/each}
          </ol>
        {/if}
      </section>
    {:else if l.stage === 'player'}
      <section class="paper card moves arrive">
        <p class="caps head">Your move, round {l.round} of {l.rounds}</p>
        <h2 class="display" tabindex="-1" data-head>Whom will you call on?</h2>
        <p class="note">
          The people you call on do exactly what their standing says, at the cost shown. The backers of other candidates
          speak as they please.
        </p>

        {#if said.length}
          <details class="heard">
            <summary>Said this round ({said.length})</summary>
            <ol class="log">
              {#each said as m, i (i)}
                {@render remark(m)}
              {/each}
            </ol>
          </details>
        {/if}

        <div class="options">
          {#each open as { f, p } (f.id)}
            <button class="option call" onclick={() => mine((g) => listCall(g, f.id))}>
              <span class="label">Call on {f.name}</span>
              <span class="gain">{@render wedge(false)}Lifts {you.name} by {p.lift}</span>
              <span class="cost" class:dear={p.after !== f.tier}>
                {p.note}{#if p.after !== f.tier}: {signed(f.tier)} → {signed(p.after)}{/if}
              </span>
              <span class="tier"><Seal size={36} label={signed(f.tier)} cracked={f.strained} /></span>
            </button>
          {/each}

          <button class="option" class:shut={!speak.available} disabled={!speak.available} onclick={() => mine(listSpeak)}>
            <span class="label">Speak for {you.name} yourself</span>
            <span class="gain">{@render wedge(false)}Lifts {you.name} by {speak.lift}</span>
            <span class={speak.available ? 'cost dear' : 'reason'}>{asked(speak.note, `you have ${s.renown}`)}</span>
          </button>

          <button class="option" class:shut={!gift.available} disabled={!gift.available} onclick={() => mine(listGift)}>
            <span class="label">Make a gift in {you.name}’s name</span>
            <span class="gain">{@render wedge(false)}Lifts {you.name} by {gift.lift}</span>
            <span class={gift.available ? 'cost dear' : 'reason'}>{asked(gift.note, `your purse holds ${s.coin}`)}</span>
          </button>

          <button class="option" class:shut={!hold.available} disabled={!hold.available} onclick={keepSilent}>
            <span class="label">Hold your peace</span>
            <span class={hold.available ? 'cost' : 'reason'}>{hold.note}</span>
          </button>
        </div>

        {#if shut.length}
          <details class="silent">
            <summary>Who will not speak for you ({shut.length})</summary>
            <ul>
              {#each shut as { f, p } (f.id)}
                <li><b>{f.name}</b>, at {signed(f.tier)}. {p.note}.</li>
              {/each}
            </ul>
          </details>
        {/if}
      </section>
    {:else if l.stage === 'claim'}
      <section class="paper card moves arrive">
        <p class="caps head">The claim</p>
        <h2 class="display" tabindex="-1" data-head>{you.name}’s turn has come</h2>
        <p class="note">More than one egg is left. Choose which the wing will have.</p>
        <div class="options">
          {#each choices as breed (breed)}
            <button class="option egg-choice" onclick={() => claim(breed)}>
              <BreedNote {breed} egg lead="Claim the" />
            </button>
          {/each}
        </div>
      </section>
    {:else if l.stage === 'hatch'}
      <section class="paper card moves arrive">
        <p class="caps head">The eggs go down the list</p>
        <h2 class="display" tabindex="-1" data-head>{you.name} takes the {l.won ? BREED_NAMES[l.won] : 'egg'}</h2>
        {#if ownShown}
          <ol class="log last-word">
            {@render remark(ownShown)}
          </ol>
        {/if}
        <div class="options">
          <button class="btn" onclick={toHatching}>To the hatching</button>
        </div>
      </section>
    {:else if l.stage === 'done'}
      <section class="paper card moves arrive">
        <p class="caps head">The list is closed</p>
        <h2 class="display" tabindex="-1" data-head>{l.won ? `A ${BREED_NAMES[l.won]} for the wing` : 'Passed over'}</h2>
        {#if ownShown}
          <ol class="log last-word">
            {@render remark(ownShown)}
          </ol>
        {/if}
        <div class="options">
          <button class="btn" onclick={() => act(listAdvance)}>Read the account</button>
        </div>
      </section>
    {/if}

    {#if l.moves.length > round.length && l.stage !== 'done' && l.stage !== 'hatch'}
      <details class="said-so-far">
        <summary>Everything said at this list ({l.moves.length})</summary>
        <ol>
          {#each l.moves as m, i (i)}
            <li>
              <span class="r">Round {m.round}.</span>
              <b>{m.who}</b> on {nameOf(m.candidateId)}, {signed(m.delta)}. <i>{m.text}</i>
            </li>
          {/each}
        </ol>
      </details>
    {/if}
  {/if}
</div>

<style>
  .list {
    display: grid;
    gap: 12px;
    padding-bottom: 8px;
  }
  .block {
    margin-top: 4px;
  }
  .head {
    color: var(--ink-soft);
  }
  .board {
    margin-top: 4px;
    padding-top: 14px;
    padding-bottom: 14px;
  }
  .board h1 {
    text-align: center;
    font-size: 1rem;
    font-weight: 400;
    letter-spacing: 0.08em;
    margin-bottom: 8px;
  }
  .eggs {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 16px;
    margin-top: 10px;
    font-size: var(--step--1);
  }
  .eggs li {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    color: var(--ink);
  }
  .eggs .taken {
    color: var(--ink-soft);
    text-decoration: line-through;
  }
  .eggs .taken :global(svg) {
    opacity: 0.5;
  }
  .where {
    margin-top: 8px;
    text-align: center;
    font-size: 0.94rem;
    line-height: 1.35;
    color: var(--bad);
  }
  .where.reach {
    color: var(--good);
  }
  .field {
    margin-top: 10px;
    border-top: 1px solid var(--ink);
  }
  .row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 46px;
    padding: 4px 4px 4px 2px;
    border-bottom: 1px solid var(--rule);
    background-color: var(--paper-official);
  }
  .row.cut {
    border-bottom: 2px solid var(--wax);
    margin-bottom: 14px;
  }
  .row.cut::after {
    content: 'the eggs reach this far';
    position: absolute;
    right: 0;
    bottom: -17px;
    font-size: 0.74rem;
    font-style: italic;
    line-height: 1;
    color: var(--wax);
    background: var(--paper-official);
    padding-left: 6px;
  }
  .row.mine {
    background-color: var(--paper);
    box-shadow: inset 4px 0 0 var(--wax);
    padding-left: 10px;
  }
  .row.stirred {
    z-index: 1;
  }
  .wash {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: var(--good);
    opacity: 0;
    animation: wash 1.1s ease-out both;
  }
  .wash.down {
    background: var(--bad);
  }
  @keyframes wash {
    0% {
      opacity: 0.26;
    }
    100% {
      opacity: 0;
    }
  }
  .place {
    width: 1.2em;
    font-size: var(--step-1);
    text-align: center;
    color: var(--ink-soft);
  }
  .who {
    flex: 1;
    min-width: 0;
    line-height: 1.25;
  }
  .who b {
    display: block;
    font-size: 0.98rem;
  }
  .who small {
    font-size: 0.78rem;
    font-style: italic;
    color: var(--ink-soft);
  }
  .mine .who small {
    color: var(--wax);
    font-style: normal;
    font-weight: 700;
  }
  .delta,
  .effect {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    color: var(--good);
    font-weight: 700;
    font-size: var(--step--1);
  }
  .delta {
    animation: stamp-flat 0.32s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
  @keyframes stamp-flat {
    from {
      opacity: 0;
      transform: scale(1.7);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  .delta :global(svg),
  .effect :global(svg),
  .gain :global(svg) {
    fill: currentColor;
    flex: none;
  }
  .delta.down,
  .effect.down {
    color: var(--bad);
  }
  .score {
    min-width: 1.6em;
    text-align: right;
    font-weight: 700;
    font-size: var(--step-1);
  }
  .pin {
    position: absolute;
    left: -9px;
    top: -7px;
  }
  .won .mine .pin {
    animation: stamp 0.4s 0.2s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
  .claimed {
    display: flex;
    align-items: flex-end;
    gap: 5px;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--good);
  }

  .room {
    display: grid;
    gap: 8px;
    padding: 12px 16px 14px;
  }
  .room h2 {
    font-weight: 400;
  }
  .opening {
    font-size: 0.94rem;
    line-height: 1.45;
  }
  .log {
    display: grid;
    gap: 0;
  }
  .log li {
    padding: 7px 0 8px 10px;
    border-left: 3px solid var(--rule);
    border-bottom: 1px solid var(--rule-faint);
  }
  .log li:last-child {
    border-bottom: 0;
  }
  .log li.yours {
    border-left-color: var(--good);
  }
  .log li.yours.down {
    border-left-color: var(--bad);
  }
  .voice {
    min-height: 7.4rem;
    animation: land 0.34s ease-out both;
  }
  .speaker {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 12px;
  }
  .speaker b {
    font-size: 1.5rem;
    line-height: 1.2;
  }
  .voice .effect {
    font-size: 0.94rem;
  }
  .voice .line {
    font-size: 1rem;
    line-height: 1.45;
    margin-top: 4px;
  }
  .earlier {
    margin-top: 6px;
  }
  .who-says {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 10px;
    line-height: 1.3;
  }
  .who-says b {
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 1.16rem;
  }
  .effect {
    font-weight: 400;
  }
  .line {
    font-style: italic;
    font-size: 0.92rem;
    line-height: 1.4;
    margin-top: 1px;
  }
  .left {
    font-family: var(--font-text);
    font-style: italic;
    font-size: var(--step--1);
    letter-spacing: 0;
  }

  .moves h2 {
    font-size: var(--step-2);
    margin: 2px 0 6px;
  }
  .heard {
    margin-top: 8px;
    border-block: 1px solid var(--rule);
  }
  .heard summary,
  .silent summary,
  .said-so-far summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
    font-size: var(--step--1);
    font-style: italic;
    text-decoration: underline;
    text-underline-offset: 3px;
    list-style: none;
  }
  .silent summary::-webkit-details-marker,
  .heard summary::-webkit-details-marker,
  .said-so-far summary::-webkit-details-marker {
    display: none;
  }
  .heard .log {
    padding-bottom: 8px;
  }
  .call {
    padding-right: 58px;
  }
  .tier {
    position: absolute;
    right: 12px;
    top: 10px;
  }
  .gain {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    font-size: var(--step--1);
    color: var(--good);
    font-weight: 700;
  }
  .shut .gain {
    color: var(--ink-soft);
    font-weight: 400;
  }
  .cost {
    font-size: var(--step--1);
    line-height: 1.4;
    color: var(--ink-soft);
  }
  .cost.dear {
    color: var(--bad);
  }
  .silent {
    margin-top: 14px;
    border-top: 1px solid var(--rule);
    color: var(--ink-soft);
  }
  .silent ul {
    font-size: var(--step--1);
    line-height: 1.45;
    display: grid;
    gap: 3px;
  }
  .last-word {
    margin-top: 6px;
  }
  .egg-choice {
    gap: 8px;
  }

  .said-so-far {
    color: var(--desk-ink);
    font-size: var(--step--1);
    line-height: 1.45;
  }
  .said-so-far summary {
    justify-content: center;
  }
  .said-so-far ol {
    display: grid;
    gap: 6px;
    padding-bottom: 8px;
  }
  .said-so-far .r {
    color: var(--desk-quiet);
  }
</style>
