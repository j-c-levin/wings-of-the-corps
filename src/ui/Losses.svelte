<script lang="ts">
  import BreedMark from './BreedMark.svelte'
  import type { Fallen } from './words'

  let { lost }: { lost: Fallen[] } = $props()
</script>

<ul class="losses" aria-label="Lost">
  {#each lost as f, i (i)}
    <li style:--i={i}>
      <span class="caps how">{f.kind === 'dragon' ? 'Lost to the Corps' : 'Killed in service'}</span>
      {#if f.breed}
        <span class="mark"><BreedMark breed={f.breed} size={40} /></span>
      {/if}
      <b class="display name">{f.name}</b>
      {#if f.line}
        <span class="line">{f.line}</span>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .losses {
    display: grid;
    margin: 12px 0 10px;
    border-block: 3px double var(--ink);
    color: var(--ink);
  }
  li {
    display: grid;
    justify-items: center;
    gap: 2px;
    padding: 14px 6px 15px;
    text-align: center;
    animation: mourn 1.1s ease-out both;
    animation-delay: calc(0.5s + var(--i) * 0.7s);
  }
  li + li {
    border-top: 1px solid var(--ink);
  }
  .how {
    letter-spacing: 0.14em;
    color: var(--ink-soft);
  }
  .mark {
    display: grid;
    place-items: center;
    height: 30px;
    margin-top: 4px;
    color: var(--ink);
  }
  .name {
    font-size: var(--step-3);
    line-height: 1.05;
    text-wrap: balance;
  }
  .line {
    max-width: 30ch;
    font-size: var(--step--1);
    font-style: italic;
    line-height: 1.4;
    color: var(--ink-soft);
    text-wrap: balance;
  }
  @keyframes mourn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
</style>
