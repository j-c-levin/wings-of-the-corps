<script lang="ts">
  import { acceptOrder, BREED_NAMES, declineOrder, orderOdds, orderView, type GameState, type Odds } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Changes from './Changes.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { captainOf, condition, ms, paragraphs, RANKS, signed } from './words'

  let { s }: { s: GameState } = $props()

  let view = $derived(orderView(s))
  const first = () => orderView(s)?.freeDragons.slice(0, orderView(s)?.dragons ?? 1).map((d) => d.id) ?? []
  let chosen = $state<string[]>(first())
  let rider = $state<string | null>(null)
  let sealing = $state<'accept' | 'decline' | null>(null)

  const PIPS: Record<Odds['word'], number> = { slight: 1, fair: 2, grave: 3, desperate: 4 }

  let short = $derived(view ? view.freeDragons.length < view.dragons : true)
  let ready = $derived(view !== null && !short && chosen.length === view.dragons)
  let odds = $derived(
    ready && s.current?.kind === 'order' ? orderOdds(s, s.current.templateId, chosen, rider) : null,
  )
  let away = $derived(view ? s.dragons.filter((d) => !view.freeDragons.some((f) => f.id === d.id)) : [])
  let names = $derived(chosen.map((id) => s.dragons.find((d) => d.id === id)?.name).join(' and '))

  function toggle(id: string) {
    if (!view) return
    if (view.dragons === 1) chosen = [id]
    else if (chosen.includes(id)) chosen = chosen.filter((x) => x !== id)
    else chosen = [...chosen, id].slice(-view.dragons)
  }

  function accept() {
    if (sealing || !ready) return
    sealing = 'accept'
    const ids = [...chosen]
    const r = rider
    setTimeout(() => game.act((g) => acceptOrder(g, ids, r)), ms(430))
  }

  function decline() {
    if (sealing) return
    sealing = 'decline'
    setTimeout(() => game.act((g) => declineOrder(g)), ms(430))
  }
</script>

{#if view}
  <article class="paper card order" class:official={!view.asker}>
    {#if view.asker}
      <p class="from">
        <span class="caps">An errand, by private hand</span>
        <span class="date">Turn {s.turn}</span>
      </p>
      <h1 class="card-title">{view.title}</h1>
    {:else}
      <div class="letterhead">
        <svg viewBox="0 0 24 30" width="26" height="32" aria-hidden="true">
          <circle cx="12" cy="4" r="2.400" />
          <path d="M12 6.400V27M6.500 10.500h11M3 18c.500 6 4 9 9 9s8.500-3 9-9M3 18l-1.500 3M3 18l3 1.500M21 18l1.500 3M21 18l-3 1.500" />
        </svg>
        <p class="caps office">Admiralty Office, Whitehall</p>
        <p class="by">By the Lords Commissioners, turn {s.turn}</p>
        <hr class="rule" />
      </div>
      <h1 class="card-title centred">{view.title}</h1>
    {/if}

    <div class="card-body">
      {#each paragraphs(view.body) as p, i (i)}
        <p>{p}</p>
      {/each}
    </div>

    {#if view.asker}
      <p class="signed">
        <span class="hand">{view.asker.name}</span>
        <span class="note">{view.asker.title}; stands with you at {signed(view.asker.tier)}</span>
      </p>
    {/if}

    <dl class="particulars">
      <div>
        <dt>Wanted</dt>
        <dd>
          {view.dragons === 1 ? 'One dragon' : 'Two dragons'}, away until turn {view.returnsOn}.
        </dd>
      </div>

      <div>
        <dt>Who flies</dt>
        <dd>
          {#if short}
            <p class="blocked">
              {view.freeDragons.length === 0
                ? 'No dragon is free.'
                : `This wants two dragons and only ${view.freeDragons[0].name} is free.`}
              You cannot take this on.
            </p>
          {/if}
          <div class="picks">
            {#each view.freeDragons as d (d.id)}
              <button
                class="pick"
                aria-pressed={chosen.includes(d.id)}
                disabled={short || sealing !== null}
                onclick={() => toggle(d.id)}
              >
                <span class="box"></span>
                <BreedMark breed={d.breed} size={30} />
                <span class="grow"
                  ><b>{d.name}</b>, {BREED_NAMES[d.breed]}
                  <small>{captainOf(d, s.officers)?.name ?? 'No captain'}; free</small></span
                >
              </button>
            {/each}
          </div>
          {#each away as d (d.id)}
            <p class="away"><b>{d.name}</b> is {condition(d, s.turn).text}.</p>
          {/each}
        </dd>
      </div>

      {#if view.notable && view.riders.length && !short}
        <div>
          <dt>An officer to ride along</dt>
          <dd>
            <p class="note lead">
              A notable service. Whoever rides has it on their record if it comes off, and shares its dangers.
            </p>
            <div class="picks">
              <button class="pick" aria-pressed={rider === null} disabled={sealing !== null} onclick={() => (rider = null)}>
                <span class="box"></span><span class="grow">No one</span>
              </button>
              {#each view.riders as o (o.id)}
                <button
                  class="pick"
                  aria-pressed={rider === o.id}
                  disabled={sealing !== null}
                  onclick={() => (rider = o.id)}
                >
                  <span class="box"></span>
                  <span class="grow"
                    ><b>{o.name}</b>
                    <small>{RANKS[o.rank]}; skill {o.skill}, record {o.record}</small></span
                  >
                </button>
              {/each}
            </div>
          </dd>
        </div>
      {/if}

      {#if odds}
        <div class="danger">
          <dt>The danger</dt>
          <dd>
            <p class="word">
              <span class="display">{odds.word}</span>
              <span class="pips" aria-hidden="true">
                {#each [1, 2, 3, 4] as n (n)}
                  <i class:on={n <= PIPS[odds.word]}></i>
                {/each}
              </span>
              <span class="pct"><b>{Math.round(odds.success * 100)}%</b> to succeed</span>
            </p>
            <p class="stake">At stake: <b>{odds.atStake}</b>.</p>
            <Changes changes={view.failCost} />
          </dd>
        </div>
      {/if}
    </dl>

    <div class="options">
      {#if !short}
        <button class="btn accept" class:sealed={sealing === 'accept'} disabled={!ready || sealing !== null} onclick={accept}>
          {ready ? `Accept, and send ${names}` : 'Choose who flies'}
          {#if sealing === 'accept'}
            <span class="chosen"><Seal size={48} mark /></span>
          {/if}
        </button>
      {/if}
      <button class="option" class:passed={sealing === 'accept'} disabled={sealing !== null} onclick={decline}>
        <span class="label">{view.asker ? `Decline ${view.asker.name}` : 'Beg off'}</span>
        <Changes changes={view.declineCost} empty="No change you can foresee" />
        {#if sealing === 'decline'}
          <span class="chosen"><Seal size={48} kind="pitch" mark /></span>
        {/if}
      </button>
    </div>
  </article>
{/if}

<style>
  .from {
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
  .letterhead {
    text-align: center;
    margin-bottom: 14px;
  }
  .letterhead svg {
    display: block;
    margin: 0 auto 4px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-linecap: round;
  }
  .office {
    font-size: 1.05rem;
    letter-spacing: 0.1em;
  }
  .by {
    font-style: italic;
    font-size: var(--step--1);
    color: var(--ink-soft);
    margin-bottom: 8px;
  }
  .centred {
    text-align: center;
  }
  .signed {
    margin-top: 10px;
    display: grid;
    justify-items: end;
    text-align: right;
  }
  .signed .hand {
    font-size: 2rem;
  }
  .blocked {
    color: var(--bad);
    font-weight: 700;
    margin-bottom: 8px;
  }
  .away {
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
    margin-top: 6px;
  }
  .lead {
    margin-bottom: 8px;
  }
  .word {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .word .display {
    font-size: var(--step-3);
    line-height: 1;
    text-transform: capitalize;
  }
  .pips {
    display: inline-flex;
    gap: 4px;
    align-self: center;
  }
  .pips i {
    width: 11px;
    height: 11px;
    border: 1px solid var(--ink);
    transform: rotate(45deg);
  }
  .pips i.on {
    background: var(--wax);
    border-color: var(--wax-deep);
  }
  .pct {
    margin-left: auto;
    font-variant-numeric: lining-nums;
  }
  .stake {
    margin: 4px 0 6px;
  }
  .accept {
    position: relative;
  }
  .accept.sealed {
    opacity: 1;
  }
  .accept .chosen {
    position: absolute;
    right: 8px;
    top: 50%;
    margin-top: -24px;
    animation: stamp 0.34s cubic-bezier(0.3, 1.3, 0.5, 1) both;
  }
</style>
