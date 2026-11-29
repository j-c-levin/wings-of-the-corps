<script lang="ts">
  import { BREED_NAMES, eligibleCandidates, putForward, type GameState } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { ms, RANKS } from './words'

  let { s }: { s: GameState } = $props()

  let candidates = $derived(eligibleCandidates(s))
  let sealing = $state<string | null>(null)

  function pick(id: string | null) {
    if (sealing) return
    sealing = id ?? 'aside'
    setTimeout(() => game.act((g) => putForward(g, id)), ms(430))
  }

  const kin = (id: string | null) => s.figures.find((f) => f.id === id)?.name
</script>

<article class="paper card official">
  <p class="caps head">The Allotment of Eggs, list no. {s.nextList.number}</p>
  <hr class="rule" />
  <h1 class="card-title">A name for the list</h1>

  <div class="card-body">
    <p>
      The list sits today, and your covert may put forward one officer. Whoever takes an egg becomes its captain and
      leaves your pool of candidates for good.
    </p>
  </div>

  <ul class="eggs">
    {#each s.nextList.eggs as breed, i (i)}
      <li><BreedMark {breed} egg size={30} /><span>{BREED_NAMES[breed]}</span></li>
    {/each}
  </ul>

  <div class="options">
    {#each candidates as o (o.id)}
      <button
        class="option"
        class:passed={sealing !== null && sealing !== o.id}
        disabled={sealing !== null}
        onclick={() => pick(o.id)}
      >
        <span class="label">Put forward {o.name}</span>
        <span class="about">
          {RANKS[o.rank]}; record {o.record}{o.kinOf ? `; kin to ${kin(o.kinOf)}` : ''}
        </span>
        {#if o.deeds.length}
          <span class="about deeds">{o.deeds.join('. ')}.</span>
        {/if}
        {#if sealing === o.id}
          <span class="chosen"><Seal size={48} mark /></span>
        {/if}
      </button>
    {:else}
      <p class="nobody">
        You have no officer who can stand: every one is a captain already, held beside a dragon, or gone.
      </p>
    {/each}
    <button
      class="option"
      class:passed={sealing !== null && sealing !== 'aside'}
      disabled={sealing !== null}
      onclick={() => pick(null)}
    >
      <span class="label">{candidates.length ? 'Stand aside this time' : 'Let the list pass'}</span>
      <span class="about">The eggs go to other coverts. Officers you hold back beside a dragon will resent it.</span>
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
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    margin-top: 12px;
    font-size: var(--step--1);
  }
  .eggs li {
    display: flex;
    align-items: flex-end;
    gap: 6px;
  }
  .about {
    font-size: var(--step--1);
    color: var(--ink-soft);
    line-height: 1.4;
  }
  .deeds {
    font-style: italic;
  }
  .nobody {
    font-weight: 700;
    color: var(--bad);
  }
</style>
