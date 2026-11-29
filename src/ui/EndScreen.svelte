<script lang="ts">
  import type { Ending, GameState } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Changes from './Changes.svelte'
  import Losses from './Losses.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { fallen, minus } from './words'

  let { s }: { s: GameState } = $props()

  const ENDINGS: Record<Ending, { over: string; title: string; line: string; good: boolean }> = {
    promoted: {
      over: 'Admiralty Office, Whitehall',
      title: 'A larger covert',
      line: 'Your name is made. Their Lordships are pleased to give you a bigger command, and bigger troubles to go with it.',
      good: true,
    },
    relieved: {
      over: 'Admiralty Office, Whitehall',
      title: 'Relieved of command',
      line: 'You fell below what was expected of you and stayed there. Their Lordships have found another officer for the covert.',
      good: false,
    },
    'wing-lost': {
      over: 'Admiralty Office, Whitehall',
      title: 'The wing is lost',
      line: 'A covert with no dragon is a field with a flagpole. There is nothing left for you to command.',
      good: false,
    },
  }

  let e = $derived(ENDINGS[s.ending ?? 'relieved'])
  let told = $derived(new Set(s.reports.map((r) => `${r.title}: ${r.text}`)))
  let opening = $derived(s.epilogue[0])
  let rest = $derived(s.epilogue.slice(1).filter((p) => !told.has(p)))
</script>

<main class="column end {s.ending}">
  <article class="paper card official arrive">
    <span class="stamp"><Seal size={72} kind={e.good ? 'wax' : 'pitch'} mark /></span>
    <p class="caps over">{e.over}</p>
    <hr class="rule" />
    <h1 class="display" tabindex="-1" data-head>{e.title}</h1>
    <p class="line">{e.line}</p>
    {#if opening}
      <p class="tally">{opening}</p>
    {/if}

    {#if s.reports.length}
      <section class="last">
        <h2 class="caps">The last reports</h2>
        {#each s.reports as r, i (i)}
          {@const f = fallen(s, r.changes)}
          <div class="report">
            <h3 class="display">{r.title}</h3>
            <p>{r.text}</p>
            {#if f.lost.length}
              <Losses lost={f.lost} />
            {/if}
            <Changes changes={f.rest} />
          </div>
        {/each}
      </section>
    {/if}

    {#if rest.length}
      <section class="epilogue">
        <h2 class="caps">How it stood at the end</h2>
        {#if s.dragons.length}
          <p class="marks" aria-hidden="true">
            {#each s.dragons as d (d.id)}
              <BreedMark breed={d.breed} size={44} />
            {/each}
          </p>
        {/if}
        {#each rest as p, i (i)}
          <p>{minus(p)}</p>
        {/each}
      </section>
    {/if}

    <div class="options">
      <button class="btn" onclick={() => game.begin()}>New mission</button>
      <button class="btn quiet" onclick={() => (game.screen = 'title')}>Title page</button>
    </div>

    {#if s.chronicle.length}
      <details class="chronicle">
        <summary class="caps">The chronicle of the mission ({s.chronicle.length})</summary>
        <ol>
          {#each s.chronicle as entry, i (i)}
            <li>{entry}</li>
          {/each}
        </ol>
      </details>
    {/if}
  </article>
</main>

<style>
  .end {
    padding-block: calc(18px + env(safe-area-inset-top)) calc(28px + env(safe-area-inset-bottom));
  }
  .card {
    padding-top: 26px;
  }
  .relieved .card,
  .wing-lost .card {
    border-top: 6px solid var(--pitch);
  }
  .promoted .card {
    border-top: 6px solid var(--wax);
  }
  .over {
    text-align: center;
    font-size: 1rem;
    letter-spacing: 0.1em;
    margin-bottom: 8px;
    padding-inline: 50px;
  }
  .stamp {
    position: absolute;
    right: 6px;
    top: 8px;
    animation: stamp 0.45s 0.5s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
  h1 {
    font-size: var(--step-4);
    line-height: 1;
    margin: 30px 0 10px;
    text-wrap: balance;
    animation: land 0.5s 0.15s ease-out both;
  }
  .line {
    font-size: var(--step-1);
    line-height: 1.4;
    font-style: italic;
  }
  .tally {
    margin-top: 14px;
    padding: 10px 0;
    border-block: 1px solid var(--rule);
  }
  section {
    margin-top: 20px;
  }
  h2 {
    font-size: 1.05rem;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-align: center;
    padding-bottom: 6px;
    border-bottom: 3px double var(--ink);
  }
  .report {
    padding: 10px 0 12px;
    border-bottom: 1px solid var(--rule);
    display: grid;
    gap: 4px;
  }
  .report h3 {
    font-size: var(--step-1);
  }
  .report p {
    font-size: 0.94rem;
    line-height: 1.5;
  }
  .epilogue {
    display: grid;
    gap: 0.6em;
  }
  .epilogue p {
    font-size: 0.96rem;
  }
  .marks {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    gap: 10px;
    padding-top: 6px;
  }
  .options {
    margin-top: 22px;
  }
  .chronicle {
    margin-top: 14px;
  }
  .chronicle summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 1rem;
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-thickness: 1px;
    list-style: none;
  }
  .chronicle summary::-webkit-details-marker {
    display: none;
  }
  .chronicle ol {
    font-size: 0.94rem;
    line-height: 1.45;
    border-top: 1px solid var(--ink);
  }
  .chronicle li {
    padding: 6px 0;
    border-bottom: 1px solid var(--rule-faint);
  }
</style>
