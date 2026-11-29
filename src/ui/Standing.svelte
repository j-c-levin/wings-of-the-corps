<script lang="ts">
  import { slide } from 'svelte/transition'
  import { BREED_NAMES, dragonStatus, standingRead, turnsToList, type GameState } from '../game'
  import BreedMark from './BreedMark.svelte'
  import BreedNote from './BreedNote.svelte'
  import { ms, STANDING_LINES, statusText } from './words'

  let { s, compact = false }: { s: GameState; compact?: boolean } = $props()

  let open = $state(false)
  let eggsOpen = $state(false)
  let read = $derived(standingRead(s))
  let under = $derived(read.word === 'in danger' || read.word === 'patience nearly spent')
  let asked = $derived(s.expectation > 0)
  const pct = (n: number) => Math.max(0, Math.min(100, (n / read.goal) * 100))
  let listIn = $derived(turnsToList(s))
  let breeds = $derived([...new Set(s.nextList.eggs)])
</script>

{#if compact}
  <header class="standing brief">
    <span class="caps">Turn {s.turn}</span>
    <span><b class="num">{s.renown}</b> renown of {read.goal}{#if asked}, <i>{read.word}</i>{/if}</span>
    <span class="caps">Purse {s.coin}</span>
  </header>
{:else}
  <header class="standing" class:under>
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
        {#if asked}
          <span class="word {read.word.replaceAll(' ', '-')}">
            {#if under}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 11L1 1.500h10Z" /></svg>
            {/if}
            <span class="display">{read.word}</span>
          </span>
        {/if}
      </span>
      <span class="track" aria-hidden="true">
        <span class="zone" style:width="{pct(s.expectation)}%"></span>
        <span class="filled" style:width="{pct(s.renown)}%"></span>
        {#if asked}
          <span class="tick" style:left="{pct(s.expectation)}%"></span>
        {/if}
        <span class="marker" style:left="{pct(s.renown)}%"></span>
        <span class="goal"></span>
      </span>
      <span class="under-line">
        <span class="plain">{asked ? STANDING_LINES[read.word] : 'Nothing is expected of you yet.'}</span>
        <span class="why">{open ? 'Close' : 'What is this?'}</span>
      </span>
    </button>

    {#if open}
      <div class="explain" transition:slide={{ duration: ms(200) }}>
        <p>
          Reach {read.goal} renown and the Admiralty gives you a larger covert. The hatched part of the line is what is
          expected of you{asked ? `, about ${Math.min(read.goal, Math.round(s.expectation))} now` : ''}. It rises a little
          every time you succeed, and from the middle of the mission it creeps up by itself, faster the more dragons you
          keep.
        </p>
        <p>
          Above the line you are <b>secure</b>, then <b>comfortable</b>, then <b>watched</b> as it closes on you. Below
          it you are <b>in danger</b>. Stay below and their Lordships’ <b>patience</b> runs out within a few turns, and
          you are relieved of command.
        </p>
      </div>
    {/if}

    <ul class="minute">
      <li>
        {#if listIn === null}
          <span class="quiet-line">No list is expected: the wing is full.</span>
        {:else}
          <button class="list-line" aria-expanded={eggsOpen} onclick={() => (eggsOpen = !eggsOpen)}>
            <span class="eggs">
              {#each s.nextList.eggs as breed, i (i)}
                <BreedMark {breed} egg size={18} />
              {/each}
            </span>
            <span class="grow"
              ><b
                >{listIn === 0
                  ? 'The list sits now'
                  : listIn === 1
                    ? 'The list sits next turn'
                    : `The list sits in ${listIn} turns`}</b
              >: {s.nextList.eggs.map((b) => BREED_NAMES[b]).join(', ')}</span
            >
            <span class="why">{eggsOpen ? 'Close' : 'The eggs'}</span>
          </button>
        {/if}
      </li>
      {#if eggsOpen && listIn !== null}
        <li class="breeds" transition:slide={{ duration: ms(200) }}>
          {#each breeds as breed (breed)}
            <BreedNote {breed} egg />
          {/each}
        </li>
      {/if}
      {#each s.dragons as d (d.id)}
        {@const st = dragonStatus(s, d.id)}
        <li class="dragon {st.state}">
          <BreedMark breed={d.breed} size={26} />
          <span><b>{d.name}</b> <span class="breed">{BREED_NAMES[d.breed]}</span></span>
          <span class="cond">{statusText(st)}</span>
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
  .purse {
    color: var(--desk-ink);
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
    flex-wrap: wrap;
    gap: 2px 12px;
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
    margin-left: auto;
    font-size: var(--step-1);
    font-style: italic;
  }
  .word .display {
    display: inline-block;
  }
  .word .display::first-letter {
    text-transform: uppercase;
  }
  .word svg {
    fill: currentColor;
  }
  .word.watched {
    border-bottom: 1px dashed var(--desk-quiet);
  }
  .word.in-danger,
  .word.patience-nearly-spent {
    color: var(--paper);
    background: var(--wax);
    padding: 1px 10px 2px;
    border-radius: 2px;
    font-style: normal;
  }
  .word.patience-nearly-spent {
    outline: 1px solid var(--paper);
    outline-offset: -4px;
    padding: 4px 12px 5px;
    animation: toll 1.6s ease-in-out 2;
  }
  @keyframes toll {
    50% {
      box-shadow: 0 0 0 5px color-mix(in srgb, var(--wax) 45%, #0000);
    }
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
    opacity: 0.8;
    transition: width 0.5s ease;
  }
  .under .zone {
    height: 12px;
    background: repeating-linear-gradient(-55deg, var(--desk-ink) 0 1.5px, #0000 1.5px 5px);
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
  .under-line {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 14px;
    margin-top: 10px;
    font-size: var(--step--1);
    line-height: 1.4;
    color: var(--desk-quiet);
  }
  .under .plain {
    color: var(--desk-ink);
    font-weight: 700;
  }
  .why {
    flex: none;
    font-style: italic;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    color: var(--desk-quiet);
  }
  .explain {
    font-size: var(--step--1);
    line-height: 1.5;
    padding: 6px 0 4px;
    display: grid;
    gap: 6px;
  }
  .minute {
    margin-top: 4px;
    padding-top: 2px;
    border-top: 1px solid var(--desk-rule);
    display: grid;
    gap: 2px;
    font-size: var(--step--1);
    line-height: 1.4;
  }
  .minute li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 26px;
  }
  .list-line {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
  }
  .quiet-line {
    min-height: 36px;
    display: flex;
    align-items: center;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .eggs {
    display: inline-flex;
    gap: 1px;
    align-items: flex-end;
    color: var(--desk-accent);
  }
  .minute .breeds {
    display: grid;
    gap: 10px;
    padding: 4px 0 12px;
    margin-bottom: 4px;
    border-bottom: 1px solid var(--desk-rule);
    color: var(--desk-ink);
  }
  .breeds :global(svg) {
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
