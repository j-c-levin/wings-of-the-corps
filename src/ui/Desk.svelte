<script lang="ts">
  import type { GameState } from '../game'
  import Changes from './Changes.svelte'
  import EventCard from './EventCard.svelte'
  import OrderCard from './OrderCard.svelte'
  import PutForwardCard from './PutForwardCard.svelte'
  import ResultCard from './ResultCard.svelte'
  import Standing from './Standing.svelte'

  let { s }: { s: GameState } = $props()

  let key = $derived(`${s.turn}-${s.phase}-${s.current?.kind ?? ''}`)
</script>

<div class="column desk">
  <Standing {s} />

  {#key key}
    <div class="pile">
      {#if s.phase === 'event' && s.reports.length}
        <section class="reports" aria-label="Come back this turn">
          {#each s.reports as r, i (i)}
            <article class="paper report arrive" style:animation-delay="{i * 90}ms">
              <p class="caps head">Returned</p>
              <h2 class="display">{r.title}</h2>
              <p class="text">{r.text}</p>
              <Changes changes={r.changes} />
            </article>
          {/each}
        </section>
      {/if}

      <div class="arrive hero" style:animation-delay="{s.phase === 'event' ? s.reports.length * 90 : 0}ms">
        {#if s.phase === 'result'}
          <ResultCard {s} />
        {:else if s.current?.kind === 'event'}
          <EventCard {s} />
        {:else if s.current?.kind === 'order'}
          <OrderCard {s} />
        {:else if s.current?.kind === 'putForward'}
          <PutForwardCard {s} />
        {/if}
      </div>
    </div>
  {/key}
</div>

<style>
  .desk {
    padding-bottom: 28px;
  }
  .pile {
    margin-top: 16px;
    display: grid;
    gap: 12px;
  }
  .reports {
    display: grid;
    gap: 8px;
  }
  .report {
    margin-inline: 10px 0;
    padding: 12px 16px 14px;
    background-color: var(--paper-shade);
    transform-origin: top left;
  }
  .report .head {
    color: var(--ink-soft);
  }
  .report h2 {
    font-size: var(--step-1);
    margin: 2px 0 4px;
  }
  .report .text {
    font-size: 0.94rem;
    line-height: 1.5;
    margin-bottom: 8px;
  }
</style>
