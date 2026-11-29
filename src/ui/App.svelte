<script lang="ts">
  import { tick } from 'svelte'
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
  let opener: HTMLElement | null = null
  let s = $derived(game.s)
  let place = $derived(
    s
      ? `${game.screen}-${s.seed}-${s.turn}-${s.phase}-${s.current?.kind ?? ''}-${s.list?.stage ?? ''}-${s.list?.round ?? ''}`
      : 'title',
  )

  $effect(() => {
    void game.theme
    const desk = getComputedStyle(document.documentElement).getPropertyValue('--desk').trim()
    if (desk) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', desk)
  })

  let seen = ''
  $effect(() => {
    if (place === seen) return
    const first = seen === ''
    seen = place
    window.scrollTo(0, 0)
    if (first) return
    void tick().then(() => document.querySelector<HTMLElement>('[data-head]')?.focus({ preventScroll: true }))
  })

  function open(which: 'people' | 'wing', e: MouseEvent) {
    opener = e.currentTarget as HTMLElement
    sheet = which
  }

  function close() {
    sheet = null
    void tick().then(() => opener?.focus({ preventScroll: true }))
  }

  function toTitle() {
    sheet = null
    game.screen = 'title'
  }
</script>

{#if game.screen === 'title' || !s}
  <Title />
{:else if s.phase === 'ended'}
  <EndScreen {s} />
{:else}
  <div class="page" inert={sheet !== null}>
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
        <button onclick={(e) => open('people', e)}>
          <Seal size={24} />
          <span class="caps">The people</span>
        </button>
        <button onclick={(e) => open('wing', e)}>
          <BreedMark breed="yellowReaper" size={32} />
          <span class="caps">The wing</span>
        </button>
        <button class="leave" onclick={toTitle}>
          <span class="caps">Title page</span>
        </button>
      </div>
    </nav>
  </div>

  {#if sheet === 'people'}
    <PeopleSheet {s} onclose={close} />
  {:else if sheet === 'wing'}
    <WingSheet {s} onclose={close} />
  {/if}
{/if}

<style>
  .page {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .play {
    flex: 1;
    padding-bottom: 20px;
  }
  .problem {
    margin-top: 12px;
    color: var(--desk-ink);
    font-style: italic;
    font-size: var(--step--1);
  }
  .bar {
    background-color: var(--desk-deep);
    background-image: var(--grain);
    border-top: 1px solid var(--desk-rule);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .inner {
    display: grid;
    grid-template-columns: 1fr 1fr auto;
    min-height: var(--bar);
  }
  .bar button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    min-height: var(--bar);
    color: var(--desk-ink);
  }
  .bar button + button {
    border-left: 1px solid var(--desk-rule);
  }
  .bar .caps {
    font-size: 1rem;
    letter-spacing: 0.07em;
    white-space: nowrap;
  }
  .bar .leave {
    padding-inline: 14px 4px;
    color: var(--desk-quiet);
  }
  .bar .leave .caps {
    font-size: var(--step--1);
  }
  .bar :global(.dragon) {
    color: var(--desk-accent);
  }
</style>
