<script lang="ts">
  import { eligibleCandidates, figureRead, putForward, type GameState, type Officer } from '../game'
  import BreedNote from './BreedNote.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { minus, ms, RANKS, signed } from './words'

  let { s }: { s: GameState } = $props()

  let candidates = $derived(eligibleCandidates(s))
  let held = $derived(s.officers.filter((o) => o.status === 'serving' && o.heldForDragonId !== null))
  let riding = $derived(
    s.officers.filter((o) => o.status === 'serving' && s.active.some((a) => a.riderId === o.id) && o.heldForDragonId === null),
  )
  let breeds = $derived([...new Set(s.nextList.eggs)])
  let sealing = $state<string | null>(null)

  $effect(() => {
    if (game.problem) sealing = null
  })

  function pick(id: string | null) {
    if (sealing) return
    sealing = id ?? 'aside'
    game.later((g) => putForward(g, id), ms(430))
  }

  const kin = (o: Officer) => s.figures.find((f) => f.id === o.kinOf)
  const dragonName = (id: string | null) => s.dragons.find((d) => d.id === id)?.name
  const count = (breed: string) => s.nextList.eggs.filter((b) => b === breed).length
</script>

<article class="paper card official">
  <p class="caps head">The Allotment of Eggs, list no. {s.nextList.number}</p>
  <hr class="rule" />
  <h1 class="card-title" tabindex="-1" data-head>A name for the list</h1>

  <div class="card-body">
    <p>
      The list sits today, and your covert may put forward one officer. An officer’s record is what speaks for them
      there, with your own renown behind it. Whoever takes an egg becomes its captain and leaves your pool of
      candidates for good.
    </p>
  </div>

  <details class="eggs">
    <summary>
      <ul aria-label="Eggs on offer">
        {#each breeds as breed (breed)}
          <li><BreedNote {breed} egg brief count={count(breed)} /></li>
        {/each}
      </ul>
      <span class="more">What each breed is</span>
    </summary>
    <ul class="notes">
      {#each breeds as breed (breed)}
        <li><BreedNote {breed} mark={false} /></li>
      {/each}
    </ul>
  </details>

  <div class="options">
    {#each candidates as o (o.id)}
      {@const f = kin(o)}
      <button
        class="option"
        class:passed={sealing !== null && sealing !== o.id}
        disabled={sealing !== null}
        onclick={() => pick(o.id)}
      >
        <span class="label">Put forward {o.name}</span>
        <span class="about">
          {RANKS[o.rank]}; <b>record {minus(o.record)}</b>{#if o.deeds.length}: <i>{o.deeds.join('; ')}</i>{/if}
        </span>
        {#if f}
          <span class="about kin">
            <b>Kin to {f.name}</b>, who stands with you at {signed(f.tier)}. {minus(figureRead(s, f.id).atList)}
          </span>
        {/if}
        {#if sealing === o.id}
          <span class="chosen"><Seal size={48} mark /></span>
        {/if}
      </button>
    {:else}
      <p class="nobody">
        You have no officer who can stand: every one is a captain already, held beside a dragon, away on an order, or gone.
      </p>
    {/each}

    {#if riding.length}
      <p class="held">
        {#each riding as o (o.id)}
          <span><b>{o.name}</b> is away on an order and cannot stand.</span>
        {/each}
      </p>
    {/if}

    {#if held.length}
      <p class="held">
        {#each held as o (o.id)}
          <span><b>{o.name}</b> is held beside {dragonName(o.heldForDragonId)} and cannot stand.</span>
        {/each}
        <span>An officer held back resents every list that passes.</span>
      </p>
    {/if}

    <button
      class="option"
      class:passed={sealing !== null && sealing !== 'aside'}
      disabled={sealing !== null}
      onclick={() => pick(null)}
    >
      <span class="label">{candidates.length ? 'Stand aside this time' : 'Let the list pass'}</span>
      <span class="about">The eggs go to other coverts.</span>
      {#if sealing === 'aside'}
        <span class="chosen"><Seal size={48} kind="pitch" mark /></span>
      {/if}
    </button>
  </div>
</article>

<style>
  .head {
    text-align: center;
    margin-bottom: 8px;
    font-size: 1rem;
  }
  .card-title {
    margin-top: 14px;
  }
  .eggs {
    margin-top: 14px;
    border-block: 1px solid var(--rule);
  }
  .eggs summary {
    display: grid;
    gap: 4px;
    padding: 10px 0;
    cursor: pointer;
    list-style: none;
  }
  .eggs summary::-webkit-details-marker {
    display: none;
  }
  .eggs ul {
    display: grid;
    gap: 6px;
  }
  .more {
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .eggs[open] .more {
    display: none;
  }
  .notes {
    padding-bottom: 12px;
  }
  .about {
    font-size: var(--step--1);
    color: var(--ink-soft);
    line-height: 1.4;
  }
  .about b {
    color: var(--ink);
  }
  .kin {
    padding-left: 9px;
    border-left: 3px solid var(--brass);
  }
  .held {
    display: grid;
    gap: 2px;
    padding: 8px 10px;
    font-size: var(--step--1);
    line-height: 1.4;
    color: var(--ink-soft);
    border-left: 3px solid var(--wax);
  }
  .nobody {
    font-weight: 700;
    color: var(--bad);
  }
</style>
