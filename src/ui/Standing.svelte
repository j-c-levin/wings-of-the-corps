<script lang="ts">
  import { slide } from 'svelte/transition'
  import { BREED_NAMES, standingRead, type GameState } from '../game'
  import { NO_MORE_LISTS } from '../game/balance'
  import BreedMark from './BreedMark.svelte'
  import { condition, ms } from './words'

  let { s, compact = false }: { s: GameState; compact?: boolean } = $props()

  let open = $state(false)
  let read = $derived(standingRead(s))
  let expected = $derived(Math.ceil(s.expectation))
  const pct = (n: number) => Math.max(0, Math.min(100, (n / read.goal) * 100))
  let listIn = $derived(s.nextList.onTurn - s.turn)
  let noList = $derived(s.nextList.onTurn >= NO_MORE_LISTS)
</script>

{#if compact}
  <header class="standing brief">
    <span class="caps">Turn {s.turn}</span>
    <span><b class="num">{s.renown}</b> renown of {read.goal}, <i>{read.word}</i></span>
    <span class="caps">Purse {s.coin}</span>
  </header>
{:else}
<header class="standing">
  <div class="top">
    <span class="caps">Turn {s.turn}</span>
    <span class="caps purse">Purse {s.coin}</span>
  </div>

  <button class="renown" aria-expanded={open} onclick={() => (open = !open)}>
    <span class="line">
      <span class="figure"
        ><span class="num">{s.renown}</span>
        <span class="of">renown of {read.goal}</span></span
      >
      <span class="word {read.word.replace(' ', '-')}">
        {#if read.word === 'in danger'}
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 11L1 1.500h10Z" /></svg>
        {/if}
        <span class="display">{read.word}</span>
      </span>
    </span>
    <span class="track" aria-hidden="true">
      <span class="zone" style:width="{pct(s.expectation)}%"></span>
      <span class="filled" style:width="{pct(s.renown)}%"></span>
      {#if s.expectation > 0}
        <span class="tick" style:left="{pct(s.expectation)}%"></span>
      {/if}
      <span class="marker" style:left="{pct(s.renown)}%"></span>
      <span class="goal"></span>
    </span>
    <span class="under">
      <span>{expected > 0 ? `Expected of you: ${expected}` : 'Nothing is expected of you yet'}</span>
      <span class="why">{open ? 'Close' : 'What is this?'}</span>
    </span>
  </button>

  {#if open}
    <div class="explain" transition:slide={{ duration: ms(200) }}>
      <p>
        Reach {read.goal} renown and the Admiralty gives you a larger covert. The hatched part of the line is what is
        expected of you. It rises every time you succeed, creeps up as the mission goes on, and creeps faster the more
        dragons you keep.
      </p>
      <p>
        <b>Secure</b> is well clear of it, <b>watched</b> is close above it, and <b>in danger</b> is below it: stay
        there for long and you are relieved of command.
      </p>
    </div>
  {/if}

    <ul class="minute">
      <li class="list-line">
        {#if noList}
          <span>No list is expected: the wing is full.</span>
        {:else}
          <span class="eggs">
            {#each s.nextList.eggs as breed, i (i)}
              <BreedMark {breed} egg size={17} />
            {/each}
          </span>
          <span
            ><b>{listIn <= 0 ? 'The list sits now' : listIn === 1 ? 'The list sits next turn' : `The list sits in ${listIn} turns`}</b
            >: {s.nextList.eggs.map((b) => BREED_NAMES[b]).join(', ')}</span
          >
        {/if}
      </li>
      {#each s.dragons as d (d.id)}
        {@const c = condition(d, s.turn)}
        <li class="dragon {c.state}">
          <BreedMark breed={d.breed} size={26} />
          <span><b>{d.name}</b> <span class="breed">{BREED_NAMES[d.breed]}</span></span>
          <span class="cond">{c.text}</span>
        </li>
      {:else}
        <li class="dragon none"><span>You have no dragon.</span></li>
      {/each}
    </ul>
</header>
{/if}

<style>
  .standing {
    padding-top: calc(10px + env(safe-area-inset-top));
    color: var(--desk-ink);
  }
  .brief {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    font-size: var(--step--1);
    color: var(--desk-quiet);
  }
  .brief span:nth-child(2) {
    color: var(--desk-ink);
  }
  .top {
    display: flex;
    justify-content: space-between;
    color: var(--desk-quiet);
  }
  .renown {
    display: block;
    width: 100%;
    padding: 2px 0 6px;
  }
  .line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .figure .num {
    font-size: var(--step-3);
    line-height: 1.2;
  }
  .of {
    font-size: var(--step--1);
    font-style: italic;
    color: var(--desk-quiet);
  }
  .word {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    font-size: var(--step-1);
    font-style: italic;
  }
  .word::first-letter {
    text-transform: uppercase;
  }
  .word .display::first-letter {
    text-transform: uppercase;
  }
  .word .display {
    display: inline-block;
  }
  .word svg {
    fill: currentColor;
  }
  .word.in-danger {
    color: var(--paper);
    background: var(--wax);
    padding: 1px 10px 2px;
    border-radius: 2px;
    font-style: normal;
  }
  .track {
    position: relative;
    display: block;
    height: 16px;
    margin: 4px 7px 0;
    border-bottom: 1px solid var(--desk-quiet);
  }
  .zone {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 9px;
    background: repeating-linear-gradient(-55deg, var(--desk-quiet) 0 1px, #0000 1px 5px);
    opacity: 0.75;
    transition: width 0.5s ease;
  }
  .filled {
    position: absolute;
    left: 0;
    bottom: -2px;
    height: 3px;
    background: var(--desk-accent);
    transition: width 0.5s ease;
  }
  .tick {
    position: absolute;
    bottom: 0;
    height: 13px;
    border-left: 1px solid var(--desk-ink);
    transition: left 0.5s ease;
  }
  .marker {
    position: absolute;
    bottom: -7px;
    width: 14px;
    height: 14px;
    margin-left: -7px;
    border-radius: 50%;
    background: var(--wax);
    box-shadow:
      0 0 0 1.5px var(--desk),
      0 0 0 2.500px var(--desk-accent);
    transition: left 0.5s ease;
  }
  .goal {
    position: absolute;
    right: -1px;
    bottom: 0;
    height: 16px;
    border-left: 2px solid var(--desk-accent);
  }
  .goal::after {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    border: 4px solid #0000;
    border-left: 7px solid var(--desk-accent);
    border-right: 0;
    transform: translateX(-9px) scaleX(-1);
  }
  .under {
    display: flex;
    justify-content: space-between;
    margin-top: 9px;
    font-size: var(--step--1);
    color: var(--desk-quiet);
  }
  .why {
    font-style: italic;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }
  .explain {
    font-size: var(--step--1);
    line-height: 1.5;
    padding: 6px 0 4px;
    display: grid;
    gap: 6px;
  }
  .minute {
    margin-top: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--desk-rule);
    display: grid;
    gap: 3px;
    font-size: var(--step--1);
    line-height: 1.4;
  }
  .minute li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 24px;
  }
  .eggs {
    display: inline-flex;
    gap: 1px;
    align-items: flex-end;
    color: var(--desk-accent);
  }
  .dragon :global(svg) {
    color: var(--desk-quiet);
  }
  .dragon.home :global(svg) {
    color: var(--desk-accent);
  }
  .breed {
    color: var(--desk-quiet);
    font-style: italic;
  }
  .cond {
    margin-left: auto;
    font-style: italic;
    white-space: nowrap;
  }
  .dragon.away,
  .dragon.mending {
    color: var(--desk-quiet);
  }
  .dragon.away .cond,
  .dragon.mending .cond {
    color: var(--desk-ink);
  }
  b {
    font-weight: 700;
  }
</style>
