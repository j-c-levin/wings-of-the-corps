<script lang="ts">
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
  } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Hatching from './Hatching.svelte'
  import Seal from './Seal.svelte'
  import Standing from './Standing.svelte'
  import { game } from './store.svelte'
  import { ms, signed, TIER_WORDS } from './words'

  let { s }: { s: GameState } = $props()

  let l = $derived(s.list!)
  let standing = $derived(listStanding(s))
  let you = $derived(l.candidates.find((c) => c.isPlayer)!)
  let last = $derived(l.moves.at(-1))
  let heard = $derived(l.moves.filter((m) => m.round === l.round).length)
  let moved = $derived(l.stage === 'room' || l.stage === 'player' ? last : undefined)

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
</script>

<div class="column list">
  <Standing {s} compact />

  {#if l.stage === 'hatch' && hatchling}
    <div class="arrive block">
      <Hatching dragon={hatchling} captain={you.name} onward={() => act(listAdvance)} />
    </div>
  {:else}
    <article class="paper card official board">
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
        {#if l.stage === 'done'}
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
            class:cut={l.stage !== 'done' && i === l.eggs.length - 1 && i < l.candidates.length - 1}
            class:stirred={moved?.candidateId === c.id}
            animate:flip={{ duration: ms(420) }}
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
                <span class="delta" class:down={moved.delta < 0}>
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                    <path d={moved.delta < 0 ? 'M6 11L1 1.500h10Z' : 'M6 1l5 9.500H1Z'} />
                  </svg>
                  {signed(moved.delta)}
                </span>
              {/key}
            {/if}
            <span class="score num" aria-label="standing {c.score}">{c.score}</span>
            {#if c.isPlayer}
              <span class="pin"><Seal size={22} /></span>
            {/if}
          </li>
        {/each}
      </ol>
    </article>

    {#if l.stage === 'room'}
      <section class="paper card voice">
        <p class="caps head">The room, round {l.round} of {l.rounds}</p>
        {#key l.moves.length}
          <div class="said">
            {#if last}
              <p class="speaker display">{last.who}</p>
              <p class="line">{last.text}</p>
              <p class="effect" class:down={last.delta < 0}>
                <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                  <path d={last.delta < 0 ? 'M6 11L1 1.500h10Z' : 'M6 1l5 9.500H1Z'} />
                </svg>
                <b>{nameOf(last.candidateId)}</b>
                {last.delta < 0 ? 'falls' : 'rises'} by {Math.abs(last.delta)}
              </p>
            {:else}
              <p class="line opening">{l.account[0]}</p>
            {/if}
          </div>
        {/key}
        <button class="btn" onclick={() => act(listAdvance)}>
          {#if l.pending.length}
            {heard === 0 ? 'Hear the room' : 'Go on'}
            <span class="left">{l.pending.length} to come</span>
          {:else}
            The room looks to you
          {/if}
        </button>
      </section>
    {:else if l.stage === 'player'}
      <section class="paper card moves arrive">
        <p class="caps head">Your move, round {l.round} of {l.rounds}</p>
        <h2 class="display">Whom will you call on?</h2>
        <p class="note">Nobody here acts by chance. Each does what their standing says, at the cost shown.</p>

        <div class="options">
          {#each open as { f, p } (f.id)}
            <button class="option call" onclick={() => act((g) => listCall(g, f.id))}>
              <span class="label">Call on {f.name}</span>
              <span class="gain">
                <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1l5 9.500H1Z" /></svg>
                Lifts {you.name} by {p.lift}
              </span>
              <span class="cost" class:dear={p.after !== f.tier}>
                {p.note}{#if p.after !== f.tier}: {signed(f.tier)} → {signed(p.after)}{/if}
              </span>
              <span class="tier"><Seal size={36} label={signed(f.tier)} cracked={f.strained} /></span>
            </button>
          {/each}

          <button class="option" class:shut={!speak.available} disabled={!speak.available} onclick={() => act(listSpeak)}>
            <span class="label">Speak for {you.name} yourself</span>
            <span class="gain">
              <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1l5 9.500H1Z" /></svg>
              Lifts {you.name} by {speak.lift}
            </span>
            <span class={speak.available ? 'cost dear' : 'reason'}>{speak.note}</span>
          </button>

          <button class="option" class:shut={!gift.available} disabled={!gift.available} onclick={() => act(listGift)}>
            <span class="label">Make a gift in {you.name}’s name</span>
            <span class="gain">
              <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1l5 9.500H1Z" /></svg>
              Lifts {you.name} by {gift.lift}
            </span>
            <span class={gift.available ? 'cost dear' : 'reason'}>{gift.note}</span>
          </button>

          <button class="option" class:shut={!hold.available} disabled={!hold.available} onclick={() => act(listHold)}>
            <span class="label">Hold your peace</span>
            <span class={hold.available ? 'cost' : 'reason'}>{hold.note}</span>
          </button>
        </div>

        {#if shut.length}
          <div class="silent">
            <p class="caps">Who will not speak for you</p>
            <ul>
              {#each shut as { f, p } (f.id)}
                <li><b>{f.name}</b>, at {signed(f.tier)}. {p.note}.</li>
              {/each}
            </ul>
          </div>
        {/if}
      </section>
    {:else if l.stage === 'claim'}
      <section class="paper card moves arrive">
        <p class="caps head">The claim</p>
        <h2 class="display">{you.name}’s turn has come</h2>
        <p class="note">More than one egg is left. Choose which the wing will have.</p>
        <div class="options">
          {#each choices as breed (breed)}
            <button class="option egg-choice" onclick={() => act((g) => listClaim(g, breed))}>
              <BreedMark {breed} egg size={36} />
              <span class="label">Claim the {BREED_NAMES[breed]}</span>
            </button>
          {/each}
        </div>
      </section>
    {:else if l.stage === 'done'}
      <section class="paper card moves arrive">
        <p class="caps head">The list is closed</p>
        <h2 class="display">{l.won ? `A ${BREED_NAMES[l.won]} for the wing` : 'Passed over'}</h2>
        <div class="options">
          <button class="btn" onclick={() => act(listAdvance)}>Read the account</button>
        </div>
      </section>
    {/if}

    {#if l.moves.length > 1 && l.stage !== 'done'}
      <details class="said-so-far">
        <summary>What has been said so far ({l.moves.length})</summary>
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
    padding-bottom: 28px;
  }
  .block {
    margin-top: 4px;
  }
  .board {
    margin-top: 4px;
    padding-bottom: 14px;
  }
  .head {
    color: var(--ink-soft);
  }
  .board {
    padding-top: 14px;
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
    opacity: 0.55;
    text-decoration: line-through;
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
    font-size: 0.7rem;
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
    animation: land 0.3s ease-out both;
  }
  .delta svg,
  .effect svg,
  .gain svg {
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
  .claimed {
    display: flex;
    align-items: flex-end;
    gap: 5px;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--good);
  }
  .voice {
    position: sticky;
    bottom: calc(var(--bar) + env(safe-area-inset-bottom) + 8px);
    z-index: 3;
    display: grid;
    gap: 8px;
    padding: 12px 16px 14px;
    box-shadow:
      0 0 0 1px #0000000f,
      0 -10px 22px -10px var(--shadow),
      0 14px 26px -16px var(--shadow);
  }
  .said {
    min-height: 6.6rem;
    animation: land 0.3s ease-out both;
  }
  .speaker {
    font-size: 1.4rem;
  }
  .line {
    font-style: italic;
    line-height: 1.45;
    margin: 2px 0 6px;
  }
  .opening {
    font-style: normal;
  }
  .effect {
    font-size: 0.94rem;
    font-weight: 400;
  }
  .left {
    font-family: var(--font-text);
    font-style: italic;
    font-size: var(--step--1);
    letter-spacing: 0;
    opacity: 0.75;
  }

  .moves h2 {
    font-size: var(--step-2);
    margin: 2px 0 6px;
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
    margin-top: 18px;
    padding-top: 10px;
    border-top: 1px solid var(--rule);
    color: var(--ink-soft);
  }
  .silent ul {
    margin-top: 4px;
    font-size: var(--step--1);
    line-height: 1.45;
    display: grid;
    gap: 3px;
  }
  .egg-choice {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .said-so-far {
    color: var(--desk-ink);
    font-size: var(--step--1);
    line-height: 1.45;
  }
  .said-so-far summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-style: italic;
    text-decoration: underline;
    text-underline-offset: 3px;
    list-style: none;
  }
  .said-so-far summary::-webkit-details-marker {
    display: none;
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
