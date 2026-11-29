<script lang="ts">
  import { choose, currentView, type GameState } from '../game'
  import Changes from './Changes.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { ms, paragraphs } from './words'

  let { s }: { s: GameState } = $props()

  let view = $derived(currentView(s))
  let sealing = $state<string | null>(null)

  const KIND = {
    opening: { form: 'letter', head: 'Loch Laggan' },
    favour: { form: 'letter', head: 'A favour asked' },
    consequence: { form: 'letter', head: 'In consequence' },
    society: { form: 'invitation', head: '' },
    covert: { form: 'daybook', head: 'Covert day-book' },
  } as const

  let priced = $derived(view?.options.some((o) => o.price !== null) ?? false)

  $effect(() => {
    if (game.problem) sealing = null
  })

  function pick(id: string) {
    if (sealing) return
    sealing = id
    game.later((g) => choose(g, id), ms(430))
  }
</script>

{#if view}
  {@const kind = KIND[view.category]}
  <article class="paper card {kind.form} {view.category}">
    {#if kind.form === 'invitation'}
      <div class="frame">
        <svg class="flourish" viewBox="0 0 120 14" width="120" height="14" aria-hidden="true">
          <path d="M2 7c14-8 26 8 40 0s14-6 18 0c4 6 4 8 18 0s26 8 40 0" />
          <circle cx="60" cy="7" r="2.200" />
        </svg>
        <h1 class="hand invite-title" tabindex="-1" data-head>{view.title}</h1>
        <hr class="rule thin" />
      </div>
    {:else}
      <p class="head">
        <span class="caps">{kind.head}</span>
        <span class="date">Turn {s.turn}</span>
      </p>
      <h1 class="card-title" tabindex="-1" data-head>{view.title}</h1>
    {/if}

    <div class="card-body">
      {#each paragraphs(view.body) as p, i (i)}
        <p>{p}</p>
      {/each}
    </div>

    {#if priced}
      <p class="purse"><span class="caps">Your purse</span> <b class="num">{s.coin}</b> coin</p>
    {/if}

    <div class="options" class:priced>
      {#each view.options as o (o.id)}
        <button
          class="option"
          class:shut={!o.available}
          class:passed={sealing !== null && sealing !== o.id}
          disabled={!o.available || sealing !== null}
          onclick={() => pick(o.id)}
        >
          <span class="label">{o.label}</span>
          {#if o.available}
            {#if o.price !== null}
              <span class="price">Costs {o.price} of your {s.coin} coin</span>
            {/if}
            <Changes changes={o.changes} empty="No change you can foresee" />
          {:else}
            <span class="reason">Not open to you: {o.reason ?? 'not possible now'}</span>
            {#if o.lock !== 'standing' && o.changes.length}
              <span class="would">
                <span class="lead">Had it been open</span>
                <Changes changes={o.changes} />
              </span>
            {/if}
          {/if}
          {#if sealing === o.id}
            <span class="chosen"><Seal size={48} mark /></span>
          {/if}
        </button>
      {/each}
    </div>
  </article>
{/if}

<style>
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    color: var(--ink-soft);
    margin-bottom: 8px;
  }
  .date {
    font-style: italic;
    font-size: var(--step--1);
  }
  .purse {
    margin-top: 16px;
    padding-top: 8px;
    border-top: 1px solid var(--rule);
    display: flex;
    align-items: baseline;
    gap: 8px;
    color: var(--ink-soft);
  }
  .purse b {
    color: var(--ink);
    font-size: var(--step-1);
  }
  .options.priced {
    margin-top: 8px;
  }
  .price {
    font-size: var(--step--1);
    color: var(--ink-soft);
    font-style: italic;
  }
  .would {
    display: grid;
    gap: 2px;
    filter: grayscale(1);
  }
  .would .lead {
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
  }
  .consequence .head .caps {
    color: var(--bad);
  }
  .consequence {
    border-top: 5px solid var(--pitch);
  }

  .invitation {
    padding: 12px;
  }
  .invitation::before {
    content: '';
    position: absolute;
    inset: 7px;
    border: 1px solid var(--ink);
    outline: 1px solid var(--rule);
    outline-offset: 3px;
    pointer-events: none;
  }
  .invitation .frame {
    padding: 22px 14px 0;
    text-align: center;
  }
  .invitation .purse {
    margin-inline: 14px;
  }
  .invitation .card-body,
  .invitation .options {
    padding-inline: 14px;
  }
  .invitation .options {
    padding-bottom: 16px;
  }
  .flourish {
    display: block;
    margin: 0 auto 6px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 1;
    opacity: 0.7;
  }
  .flourish circle {
    fill: var(--ink);
    stroke: none;
  }
  .invite-title {
    font-weight: 400;
    font-size: 2.5rem;
    line-height: 1.05;
    padding: 4px 0 12px;
    text-wrap: balance;
  }

  .daybook {
    padding-left: 34px;
    background-image:
      linear-gradient(90deg, #0000 21px, var(--wax) 21px 22px, #0000 22px 24px, var(--wax) 24px 25px, #0000 25px),
      var(--paper-light), var(--grain);
  }
  .daybook .card-title {
    font-style: italic;
  }
</style>
