<script lang="ts">
  import Seal from './Seal.svelte'
  import { game, THEMES } from './store.svelte'
  import { DRAGON_PATH } from './words'

  let confirming = $state(false)
  let saved = $derived(game.s !== null && game.s.phase !== 'ended')
</script>

<main class="column title">
  <article class="paper sheet arrive">
    <div class="frame">
      <svg class="crest" viewBox="0 0 120 84" width="112" height="78" aria-hidden="true">
        <path
          class="dragon"
          transform="translate(12 0) scale(1.5)"
          d={DRAGON_PATH}
        />
        <path class="swash" d="M8 80c18-9 34 5 52 0s34 9 52 0" />
      </svg>

      <p class="caps over">His Majesty’s Aerial Corps</p>
      <h1 class="display">Wings <i>of the</i> Corps</h1>
      <hr class="rule" />

      <p class="premise">
        You command a covert of the Aerial Corps with one berth, a few officers and no dragon. Take the Admiralty’s
        orders, keep the right people on your side, win eggs at the list, and make your name before your promises catch
        up with you.
      </p>

      <div class="actions">
        {#if saved}
          <button class="btn" onclick={() => (game.screen = 'play')}>Continue, turn {game.s?.turn}</button>
          {#if confirming}
            <p class="note warn">This ends the mission in progress.</p>
            <button class="btn quiet" onclick={() => game.begin()}>Yes, begin a new mission</button>
          {:else}
            <button class="btn quiet" onclick={() => (confirming = true)}>Begin a new mission</button>
          {/if}
        {:else}
          <button class="btn" onclick={() => game.begin()}>Begin</button>
        {/if}
      </div>

      <span class="seal"><Seal size={62} mark /></span>
    </div>
  </article>

  <fieldset class="themes">
    <legend class="caps">The look of the desk</legend>
    <div class="row">
      {#each THEMES as t (t.id)}
        <button class="theme {t.id}" aria-pressed={game.theme === t.id} onclick={() => game.setTheme(t.id)}>
          <span class="swatch" aria-hidden="true"><i></i></span>
          <span class="name">{t.name}</span>
        </button>
      {/each}
    </div>
    <p class="about">{THEMES.find((t) => t.id === game.theme)?.note}</p>
  </fieldset>
</main>

<style>
  .title {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 14px;
    padding-block: calc(20px + env(safe-area-inset-top)) calc(20px + env(safe-area-inset-bottom));
  }
  .sheet {
    padding: 9px;
  }
  .frame {
    position: relative;
    padding: 20px 20px 22px;
    border: 1px solid var(--ink);
    outline: 1px solid var(--rule);
    outline-offset: 3px;
    text-align: center;
  }
  .crest {
    display: block;
    margin: 0 auto 10px;
  }
  .crest .dragon {
    fill: var(--ink);
  }
  .crest .swash {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.2;
  }
  .over {
    font-size: 1rem;
    letter-spacing: 0.12em;
    color: var(--ink-soft);
  }
  h1 {
    font-size: clamp(2.6rem, 13vw, 3.5rem);
    line-height: 0.98;
    margin: 6px 0 14px;
    text-wrap: balance;
  }
  h1 i {
    display: block;
    font-size: 0.5em;
    line-height: 1.5;
  }
  .premise {
    margin: 14px 0 18px;
    text-align: left;
  }
  .actions {
    display: grid;
    gap: 10px;
    padding-right: 0;
  }
  .warn {
    color: var(--bad);
  }
  .seal {
    position: absolute;
    right: -6px;
    top: -10px;
    transform: rotate(-8deg);
    animation: stamp 0.4s 0.35s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
  .themes {
    border: 0;
    margin: 0;
    padding: 0;
    color: var(--desk-ink);
    text-align: center;
  }
  legend {
    margin: 0 auto 8px;
    color: var(--desk-quiet);
  }
  .row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .theme {
    display: grid;
    justify-items: center;
    gap: 5px;
    min-height: 64px;
    padding: 9px 4px 7px;
    border-radius: 2px;
    box-shadow: inset 0 0 0 1px var(--desk-rule);
    font-size: var(--step--1);
  }
  .theme[aria-pressed='true'] {
    box-shadow: inset 0 0 0 2px var(--desk-ink);
  }
  .theme[aria-pressed='true'] .name {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .swatch {
    display: grid;
    place-items: center;
    width: 46px;
    height: 26px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px #00000040;
    background: #22342c;
  }
  .swatch i {
    width: 24px;
    height: 16px;
    background: #efe4c8;
    border-right: 5px solid #9b2a22;
  }
  .candle .swatch {
    background: #19110b;
  }
  .candle .swatch i {
    background: #d9bd88;
    border-color: #a22f1c;
  }
  .chart .swatch {
    background: #c9d6d6;
  }
  .chart .swatch i {
    background: #fbf9f1;
    border-color: #c0362a;
    box-shadow: inset 0 0 0 1px #152c52;
  }
  .about {
    margin-top: 8px;
    font-size: var(--step--1);
    font-style: italic;
    color: var(--desk-quiet);
  }
</style>
