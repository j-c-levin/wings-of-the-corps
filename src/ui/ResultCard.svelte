<script lang="ts">
  import { continueTurn, type GameState } from '../game'
  import Changes from './Changes.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { minus, paragraphs } from './words'

  let { s }: { s: GameState } = $props()
  let r = $derived(s.result)
</script>

{#if r}
  <article class="paper card result">
    <span class="stamp"><Seal size={54} mark /></span>
    <p class="caps head">What came of it</p>
    <h1 class="card-title" tabindex="-1" data-head>{r.title}</h1>
    <div class="card-body">
      {#each paragraphs(r.text) as p, i (i)}
        <p>{minus(p)}</p>
      {/each}
    </div>
    {#if r.changes.length}
      <div class="ledger">
        <Changes changes={r.changes} stacked landing />
      </div>
    {/if}
    <div class="options">
      <button class="btn" onclick={() => game.act(continueTurn)}>Continue</button>
    </div>
  </article>
{/if}

<style>
  .head {
    color: var(--ink-soft);
    margin-bottom: 8px;
  }
  .card-title {
    padding-right: 56px;
  }
  .stamp {
    position: absolute;
    top: 14px;
    right: 14px;
    animation: stamp 0.34s 0.12s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
  .ledger {
    margin-top: 16px;
    padding: 12px 0 2px;
    border-top: 1px solid var(--ink);
  }
</style>
