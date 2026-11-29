<script lang="ts">
  import BreedMark from './BreedMark.svelte'
  import Desk from './Desk.svelte'
  import EndScreen from './EndScreen.svelte'
  import ListScreen from './ListScreen.svelte'
  import PeopleSheet from './PeopleSheet.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import Title from './Title.svelte'
  import WingSheet from './WingSheet.svelte'

  let sheet = $state<'people' | 'wing' | null>(null)
  let s = $derived(game.s)
  let place = $derived(s ? `${game.screen}-${s.turn}-${s.phase}-${s.list?.stage ?? ''}-${s.list?.round ?? ''}` : 'title')

  $effect(() => {
    void game.theme
    const desk = getComputedStyle(document.documentElement).getPropertyValue('--desk').trim()
    if (desk) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', desk)
  })

  let seen = ''
  $effect(() => {
    if (place !== seen) {
      seen = place
      window.scrollTo(0, 0)
    }
  })
</script>

{#if game.screen === 'title' || !s}
  <Title />
{:else if s.phase === 'ended'}
  <EndScreen {s} />
{:else}
  <main class="play">
    {#if s.phase === 'list' && s.list}
      <ListScreen {s} />
    {:else}
      <Desk {s} />
    {/if}
    {#if game.problem}
      <p class="column problem" role="alert">That could not be done: {game.problem}.</p>
    {/if}
  </main>

  <nav class="bar" aria-label="Look things over">
    <div class="column inner">
      <button onclick={() => (sheet = 'people')}>
        <Seal size={26} />
        <span class="caps">The people</span>
      </button>
      <button onclick={() => (sheet = 'wing')}>
        <BreedMark breed="yellowReaper" size={34} />
        <span class="caps">The wing</span>
      </button>
    </div>
  </nav>

  {#if sheet === 'people'}
    <PeopleSheet {s} onclose={() => (sheet = null)} />
  {:else if sheet === 'wing'}
    <WingSheet {s} onclose={() => (sheet = null)} />
  {/if}
{/if}

<style>
  .play {
    padding-bottom: calc(var(--bar) + env(safe-area-inset-bottom) + 8px);
  }
  .problem {
    margin-top: 12px;
    color: var(--desk-ink);
    font-style: italic;
    font-size: var(--step--1);
  }
  .bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10;
    background-color: var(--desk-deep);
    background-image: var(--grain);
    border-top: 1px solid var(--desk-accent);
    box-shadow: 0 -1px 0 2px var(--desk-deep), 0 -4px 0 0 var(--desk-rule);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .inner {
    display: grid;
    grid-template-columns: 1fr 1fr;
    height: var(--bar);
  }
  .bar button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: var(--desk-ink);
  }
  .bar button + button {
    border-left: 1px solid var(--desk-rule);
  }
  .bar .caps {
    font-size: 1.02rem;
    letter-spacing: 0.08em;
  }
  .bar :global(.dragon) {
    color: var(--desk-accent);
  }
</style>
