<script lang="ts">
  import {
    acceptOrder,
    BREED_NAMES,
    declineOrder,
    dragonStatus,
    orderOdds,
    orderView,
    type GameState,
    type Odds,
  } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Changes from './Changes.svelte'
  import Seal from './Seal.svelte'
  import { game } from './store.svelte'
  import { captainOf, minus, ms, paragraphs, RANKS, signed, stakes, statusText } from './words'

  let { s }: { s: GameState } = $props()

  let view = $derived(orderView(s))
  const best = () => orderView(s)?.choices.find((c) => c.best)?.dragonIds ?? []
  let chosen = $state<string[]>(best())
  let rider = $state<string | null>(null)
  let sealing = $state<'accept' | 'decline' | null>(null)
  const few = () => (orderView(s)?.riders.length ?? 0) <= 3
  let ridersOpen = $state(few())
  let riderName = $derived(s.officers.find((o) => o.id === rider)?.name)

  const PIPS: Record<Odds['word'], number> = { slight: 1, fair: 2, grave: 3, desperate: 4 }
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
  const percent = (p: number) => `${Math.round(p * 100)}%`
  const listed = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

  let templateId = $derived(s.current?.kind === 'order' ? s.current.templateId : '')
  let ready = $derived(view !== null && view.choices.some((c) => same(c.dragonIds, chosen)))
  let odds = $derived(ready ? orderOdds(s, templateId, chosen, rider) : null)
  let away = $derived(view ? s.dragons.filter((d) => !view.freeDragons.some((f) => f.id === d.id)) : [])
  const dragonOf = (id: string) => s.dragons.find((d) => d.id === id)!
  let names = $derived(chosen.map((id) => dragonOf(id).name).join(' and '))
  let ill = $derived(stakes(view?.failCost ?? []))
  let aboard = $derived(
    ready
      ? [...chosen.map((id) => captainOf(dragonOf(id), s.officers)?.name ?? ''), ...(riderName ? [riderName] : [])].filter(Boolean)
      : [],
  )

  $effect(() => {
    if (game.problem) sealing = null
  })

  function accept() {
    if (sealing || !ready) return
    sealing = 'accept'
    const ids = [...chosen]
    const r = rider
    game.later((g) => acceptOrder(g, ids, r), ms(430))
  }

  function decline() {
    if (sealing) return
    sealing = 'decline'
    game.later((g) => declineOrder(g), ms(430))
  }
</script>

{#if view}
  <article class="paper card order" class:official={!view.asker}>
    {#if view.asker}
      <p class="from">
        <span class="caps">An errand, by private hand</span>
        <span class="date">Turn {s.turn}</span>
      </p>
      <h1 class="card-title" tabindex="-1" data-head>{view.title}</h1>
    {:else}
      <div class="letterhead">
        <svg viewBox="0 0 24 30" width="22" height="27" aria-hidden="true">
          <circle cx="12" cy="4" r="2.400" />
          <path d="M12 6.400V27M6.500 10.500h11M3 18c.500 6 4 9 9 9s8.500-3 9-9M3 18l-1.500 3M3 18l3 1.500M21 18l1.500 3M21 18l-3 1.500" />
        </svg>
        <p class="caps office">Admiralty Office, Whitehall</p>
        <hr class="rule" />
      </div>
      <h1 class="card-title centred" tabindex="-1" data-head>{view.title}</h1>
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

    <section class="who" aria-label="Who flies">
      <p class="ask">
        <span class="caps">Who flies</span>
        <span class="note">{view.dragons === 1 ? 'One dragon' : 'Two dragons'}, back on turn {view.returnsOn}</span>
      </p>
      {#if view.choices.length === 0}
        <p class="blocked">
          {view.freeDragons.length === 0 ? 'No dragon is free.' : 'Too few dragons are free for this.'} You cannot take
          this on.
        </p>
      {/if}
      <div class="picks">
        {#each view.choices as c (c.dragonIds.join('+'))}
          {@const o = orderOdds(s, templateId, c.dragonIds, rider)}
          <button
            class="pick"
            aria-pressed={same(c.dragonIds, chosen)}
            disabled={sealing !== null}
            onclick={() => (chosen = [...c.dragonIds])}
          >
            <span class="box"></span>
            <span class="marks">
              {#each c.dragonIds as id (id)}
                <BreedMark breed={dragonOf(id).breed} size={26} />
              {/each}
            </span>
            <span class="grow">
              <b>{c.dragonIds.map((id) => dragonOf(id).name).join(' and ')}</b>
              <small
                >{c.dragonIds.length > 1
                  ? c.dragonIds.map((id) => BREED_NAMES[dragonOf(id).breed]).join(' and ')
                  : `${BREED_NAMES[dragonOf(c.dragonIds[0]).breed]}, ${captainOf(dragonOf(c.dragonIds[0]), s.officers)?.name ?? 'no captain'}`}</small
              >
            </span>
            <span class="chance">
              <b class="num">{percent(o.success)}</b>
              <small>{o.word}{c.best && view.choices.length > 1 ? ', best' : ''}</small>
            </span>
          </button>
        {/each}
      </div>
      {#each away as d (d.id)}
        <p class="away"><b>{d.name}</b> is {statusText(dragonStatus(s, d.id))}.</p>
      {/each}

      {#if view.notable && view.riders.length && view.choices.length}
        <p class="ask second"><span class="caps">An officer to ride along</span></p>
        <p class="note lead">Whoever rides has the deed on their record if it comes off, and shares the danger.</p>
        {#if !ridersOpen}
          <button class="pick" aria-expanded="false" disabled={sealing !== null} onclick={() => (ridersOpen = true)}>
            <span class="grow"><b>{riderName ?? 'No one rides along'}</b></span>
            <span class="more">Choose from {view.riders.length}</span>
          </button>
        {:else}
        <div class="riders">
          <button class="rider" aria-pressed={rider === null} disabled={sealing !== null} onclick={() => (rider = null)}>
            <b>No one</b>
            <small>{view.dragons > 1 ? 'The captains fly alone' : 'The captain flies alone'}</small>
          </button>
          {#each view.riders as o (o.id)}
            <button class="rider" aria-pressed={rider === o.id} disabled={sealing !== null} onclick={() => (rider = o.id)}>
              <b>{o.name}</b>
              <small>{RANKS[o.rank]}</small>
              <small>skill {o.skill}, record {minus(o.record)}</small>
            </button>
          {/each}
        </div>
        {/if}
      {/if}
    </section>

    {#if odds}
      <section class="danger" aria-live="polite">
        <p class="word">
          <span class="caps">The danger</span>
          <span class="pct"><b class="num">{percent(odds.success)}</b> to succeed</span>
        </p>
        <p class="word">
          <span class="display">{odds.word}</span>
          <span class="pips" aria-hidden="true">
            {#each [1, 2, 3, 4] as n (n)}
              <i class:on={n <= PIPS[odds.word]}></i>
            {/each}
          </span>
        </p>
        <p class="stake">At stake: <b>{odds.atStake}</b>.</p>
      </section>
    {/if}

    {#if view.choices.length}
      <div class="outcomes">
        <section class="well">
          <h2 class="caps">If it goes well</h2>
          <Changes changes={view.gain} />
        </section>
        <section class="ill">
          <h2 class="caps">If it goes ill</h2>
          <Changes changes={ill.plain} />
          {#if ill.bodies.length}
            <ul class="bodies">
              {#each ill.bodies as b, i (i)}
                <li>
                  <b>{b.label}</b>
                  <span class="fate">{b.detail}</span>
                  {#if b.chance}
                    <span class="odds num">{b.chance}</span>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
          {#if ill.captain}
            <p class="fall">
              {#if aboard.length}Aboard: <b>{listed(aboard)}</b>.{/if}
              If a captain falls, {ill.captain}.
            </p>
          {/if}
          {#if ill.kin.length}
            <ul class="kin">
              {#each ill.kin as k (k.officer)}
                <li class:live={aboard.includes(k.officer)}>
                  <b>{k.figure}</b> {minus(k.cost)} if {k.officer} falls{#if aboard.includes(k.officer)}<span class="sr">; aboard as it stands</span>{/if}
                </li>
              {/each}
            </ul>
          {/if}
        </section>
      </div>
    {/if}

    <div class="options">
      {#if view.choices.length}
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
    margin-bottom: 12px;
  }
  .letterhead svg {
    display: block;
    margin: 0 auto 2px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-linecap: round;
  }
  .office {
    font-size: 1rem;
    letter-spacing: 0.1em;
    margin-bottom: 8px;
  }
  .centred {
    text-align: center;
  }
  .signed {
    margin-top: 8px;
    display: grid;
    justify-items: end;
    text-align: right;
  }
  .signed .hand {
    font-size: 2rem;
  }
  .who {
    margin-top: 16px;
    padding-top: 10px;
    border-top: 1px solid var(--ink);
  }
  .ask {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 6px;
    color: var(--ink-soft);
  }
  .ask.second {
    margin-top: 14px;
    margin-bottom: 0;
  }
  .blocked {
    color: var(--bad);
    font-weight: 700;
    margin-bottom: 8px;
  }
  .marks {
    display: inline-flex;
    flex: none;
  }
  .marks :global(svg + svg) {
    margin-left: -8px;
  }
  .chance {
    flex: none;
    text-align: right;
    line-height: 1.2;
  }
  .chance b {
    font-size: 1.12rem;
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
  .riders {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .rider {
    display: grid;
    align-content: center;
    min-height: 48px;
    padding: 5px 8px 6px 11px;
    border-radius: 2px;
    box-shadow: inset 0 0 0 1px var(--rule);
    line-height: 1.22;
  }
  .rider b {
    font-size: 0.9rem;
  }
  .rider small {
    white-space: nowrap;
    font-size: 0.74rem;
    font-style: italic;
    color: var(--ink-soft);
  }
  .rider[aria-pressed='true'] {
    box-shadow:
      inset 0 0 0 1.5px var(--ink),
      inset 6px 0 0 var(--wax);
    background: var(--rule-faint);
  }
  .danger {
    margin-top: 14px;
    padding: 10px 0 2px;
    border-top: 1px solid var(--ink);
  }
  .word {
    display: flex;
    align-items: baseline;
    gap: 2px 10px;
  }
  .word .caps {
    color: var(--ink-soft);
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
  }
  .pct b {
    font-size: var(--step-1);
  }
  .stake {
    margin-top: 2px;
  }
  .outcomes {
    display: grid;
    gap: 12px;
    margin-top: 12px;
  }
  .outcomes section {
    padding: 2px 0 4px 12px;
    border-left: 3px solid var(--good);
  }
  .outcomes .ill {
    border-left-color: var(--bad);
  }
  .outcomes :global(.changes) {
    font-size: 0.94rem;
    gap: 3px 14px;
  }
  .bodies {
    margin-top: 7px;
    border-top: 1px solid var(--bad);
    font-size: 0.92rem;
    line-height: 1.3;
  }
  .bodies li {
    display: flex;
    align-items: baseline;
    gap: 4px 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--rule);
    color: var(--bad);
  }
  .bodies .fate {
    margin-left: auto;
    text-align: right;
  }
  .bodies .odds {
    flex: none;
    padding: 1px 6px 2px;
    font-size: 0.8rem;
    font-weight: 700;
    white-space: nowrap;
    color: var(--paper);
    background: var(--bad);
    border-radius: 2px;
  }
  .fall {
    margin-top: 7px;
    font-size: var(--step--1);
    line-height: 1.4;
    color: var(--ink);
  }
  .kin {
    margin-top: 5px;
    display: grid;
    gap: 1px;
    font-size: var(--step--1);
    font-style: italic;
    line-height: 1.4;
    color: var(--ink-soft);
  }
  .kin .live {
    font-style: normal;
    font-weight: 700;
    color: var(--bad);
  }
  .more {
    flex: none;
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .outcomes h2 {
    font-weight: 400;
    margin-bottom: 5px;
    color: var(--good);
  }
  .outcomes .ill h2 {
    color: var(--bad);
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
