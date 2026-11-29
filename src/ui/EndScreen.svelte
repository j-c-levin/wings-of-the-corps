<script lang="ts">
  import { BREED_NAMES, standingRead, type Ending, type GameState } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { captainOf } from './words'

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
  let goal = $derived(standingRead(s).goal)
</script>

<main class="column end">
  <article class="paper card official arrive">
    <span class="stamp"><Seal size={64} kind={e.good ? 'wax' : 'pitch'} mark /></span>
    <p class="caps over">{e.over}</p>
    <hr class="rule" />
    <h1 class="display">{e.title}</h1>
    <p class="line">{e.line}</p>

    <p class="tally">
      Turn {s.turn}. Renown <b>{s.renown}</b> of {goal}, with <b>{Math.ceil(s.expectation)}</b> expected of you.
    </p>

    {#if s.epilogue.length}
      <div class="epilogue">
        {#each s.epilogue as p, i (i)}
          <p>{p}</p>
        {/each}
      </div>
    {/if}

    {#if s.dragons.length}
      <ul class="wing">
        {#each s.dragons as d (d.id)}
          <li>
            <BreedMark breed={d.breed} size={34} />
            <span><b>{d.name}</b>, {BREED_NAMES[d.breed]}; Captain {captainOf(d, s.officers)?.name ?? 'none'}</span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if s.chronicle.length}
      <section class="chronicle">
        <h2 class="caps">The chronicle of the mission</h2>
        <ol>
          {#each s.chronicle as entry, i (i)}
            <li>{entry}</li>
          {/each}
        </ol>
      </section>
    {/if}

    <div class="options">
      <button class="btn" onclick={() => game.begin()}>New mission</button>
      <button class="btn quiet" onclick={() => (game.screen = 'title')}>Title page</button>
    </div>
  </article>
</main>

<style>
  .end {
    padding-block: calc(18px + env(safe-area-inset-top)) calc(28px + env(safe-area-inset-bottom));
  }
  .card {
    padding-top: 26px;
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
    right: 8px;
    top: 6px;
    animation: stamp 0.4s 0.3s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
  h1 {
    font-size: var(--step-4);
    line-height: 1;
    margin: 20px 0 10px;
    text-wrap: balance;
  }
  .line {
    font-size: var(--step-1);
    line-height: 1.4;
    font-style: italic;
  }
  .tally {
    margin-top: 14px;
    padding: 8px 0;
    border-block: 1px solid var(--rule);
    font-size: 0.94rem;
  }
  .epilogue {
    margin-top: 14px;
    display: grid;
    gap: 0.6em;
  }
  .wing {
    margin-top: 14px;
    display: grid;
    gap: 6px;
    font-size: 0.94rem;
  }
  .wing li {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .chronicle {
    margin-top: 22px;
  }
  .chronicle h2 {
    font-size: 1.05rem;
    letter-spacing: 0.1em;
    text-align: center;
    padding-bottom: 6px;
    border-bottom: 3px double var(--ink);
  }
  .chronicle ol {
    margin-top: 8px;
    font-size: 0.94rem;
    line-height: 1.45;
  }
  .chronicle li {
    padding: 6px 0;
    border-bottom: 1px solid var(--rule-faint);
  }
</style>
