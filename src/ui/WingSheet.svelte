<script lang="ts">
  import { breedView, BREED_NAMES, dragonStatus, type GameState, type Officer } from '../game'
  import BreedMark from './BreedMark.svelte'
  import Sheet from './Sheet.svelte'
  import { captainOf, minus, RANKS, signed, statusText } from './words'

  let { s, onclose }: { s: GameState; onclose: () => void } = $props()

  let serving = $derived(s.officers.filter((o) => o.status === 'serving'))
  let lost = $derived(s.officers.filter((o) => o.status !== 'serving'))

  const dragonName = (id: string | null) => s.dragons.find((d) => d.id === id)?.name
  const kin = (o: Officer) => s.figures.find((f) => f.id === o.kinOf)?.name
  const flies = (o: Officer) => s.dragons.find((d) => d.captainId === o.id)?.name
</script>

<Sheet title="The wing" {onclose}>
  <section>
    <h2 class="caps">Dragons</h2>
    {#each s.dragons as d (d.id)}
      {@const c = dragonStatus(s, d.id)}
      {@const b = breedView(d.breed)}
      <article class="dragon">
        <span class="mark"><BreedMark breed={d.breed} size={54} /></span>
        <div>
          <h3 class="display">{d.name}</h3>
          <p class="sub">{BREED_NAMES[d.breed]}, {b.role}; {d.temper}</p>
          <p>Captain {captainOf(d, s.officers)?.name ?? 'none'}</p>
          <p class="cond {c.state}">
            <span class="dot" aria-hidden="true"></span>{c.state === 'home' ? 'At home and fit to fly' : statusText(c)}
          </p>
          <p class="breed-note">{b.note}</p>
        </div>
      </article>
    {:else}
      <p class="none">No dragon yet. One berth, one clearing, and a name to put forward at the list.</p>
    {/each}
  </section>

  <section>
    <h2 class="caps">Officers</h2>
    <p class="key">
      <b>Record</b> is what speaks for an officer at a list. <b>Loyalty</b> is how they feel they have been used: a
      slighted officer asks to transfer, and a well-used one stays. The highest <b>skill</b> aboard lifts the odds of an order.
    </p>
    {#each serving as o (o.id)}
      <article class="officer">
        <header>
          <h3 class="display">{o.name}</h3>
          <span class="rank">{RANKS[o.rank]}</span>
        </header>
        <dl class="figures">
          <div><dt>Skill</dt><dd>{o.skill}</dd></div>
          <div><dt>Record</dt><dd>{minus(o.record)}</dd></div>
          <div><dt>Loyalty</dt><dd>{signed(o.loyalty)}</dd></div>
        </dl>
        {#if flies(o)}
          <p class="tag">Captain of {flies(o)}</p>
        {/if}
        {#if o.heldForDragonId}
          <p class="tag held">Held beside {dragonName(o.heldForDragonId)}: takes the captaincy if its captain falls, and cannot stand at a list.</p>
        {/if}
        {#if o.id === s.candidateId}
          <p class="tag">Put forward for the list</p>
        {/if}
        {#if kin(o)}
          <p class="sub">Kin to {kin(o)}</p>
        {/if}
        {#if o.deeds.length}
          <ul class="deeds">
            {#each o.deeds as deed, i (i)}
              <li>{deed}</li>
            {/each}
          </ul>
        {/if}
      </article>
    {/each}
  </section>

  {#if lost.length || s.lostDragons.length}
    <section>
      <h2 class="caps">Struck from the roll</h2>
      {#each s.lostDragons as d, i (i)}
        <p class="struck"><b>{d}</b><span>Lost to the Corps</span></p>
      {/each}
      {#each lost as o (o.id)}
        <p class="struck">
          <b>{o.name}</b><span>{RANKS[o.rank]}, {o.status === 'dead' ? 'killed in service' : 'left the wing'}</span>
        </p>
      {/each}
    </section>
  {/if}

  <footer>
    <p class="note">Mission seed {s.seed}. Your place is kept on this device after every decision.</p>
  </footer>
</Sheet>

<style>
  section + section {
    margin-top: 26px;
  }
  h2 {
    font-size: 1.05rem;
    letter-spacing: 0.1em;
    text-align: center;
    padding-bottom: 6px;
    border-bottom: 3px double var(--ink);
  }
  .dragon {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    padding: 14px 0;
    border-bottom: 1px solid var(--rule);
  }
  .mark {
    display: grid;
    place-items: center;
    width: 62px;
    height: 48px;
    color: var(--ink);
  }
  h3 {
    font-size: var(--step-2);
  }
  .sub {
    font-style: italic;
    color: var(--ink-soft);
    font-size: 0.94rem;
  }
  .cond {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    font-weight: 700;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid var(--ink);
  }
  .home .dot {
    background: var(--good);
    border-color: var(--good);
  }
  .home {
    color: var(--good);
  }
  .mending {
    color: var(--bad);
  }
  .mending .dot {
    border-color: var(--bad);
    background: repeating-linear-gradient(-45deg, var(--bad) 0 1.500px, #0000 1.500px 3px);
  }
  .breed-note {
    margin-top: 6px;
    font-size: var(--step--1);
    line-height: 1.42;
    color: var(--ink-soft);
  }
  .key {
    padding: 10px 0;
    font-size: var(--step--1);
    line-height: 1.45;
    color: var(--ink-soft);
    border-bottom: 1px solid var(--rule);
  }
  .key b {
    color: var(--ink);
  }
  .none {
    padding: 14px 0;
    font-style: italic;
    color: var(--ink-soft);
  }
  .officer {
    padding: 14px 0;
    border-bottom: 1px solid var(--rule);
  }
  .officer header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
  }
  .officer h3 {
    font-size: 1.4rem;
  }
  .rank {
    font-family: var(--font-caps);
    letter-spacing: 0.05em;
    font-size: var(--step--1);
    color: var(--ink-soft);
  }
  .figures {
    display: flex;
    gap: 22px;
    margin: 4px 0 2px;
  }
  .figures div {
    display: flex;
    gap: 6px;
    align-items: baseline;
  }
  .figures dt {
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
  }
  .figures dd {
    font-weight: 700;
    font-variant-numeric: lining-nums;
  }
  .tag {
    margin-top: 4px;
    font-size: var(--step--1);
    line-height: 1.4;
    padding-left: 10px;
    border-left: 3px solid var(--brass);
  }
  .tag.held {
    border-left-color: var(--wax);
  }
  .deeds {
    margin-top: 6px;
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
    display: grid;
    gap: 2px;
  }
  .deeds li::before {
    content: '\2014\00a0';
  }
  .struck {
    display: grid;
    padding: 10px 0;
    border-bottom: 1px solid var(--rule);
  }
  .struck b {
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 1.4rem;
    line-height: 1.15;
  }
  .struck span {
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
  }
  footer {
    margin-top: 28px;
    display: grid;
    gap: 10px;
  }
</style>
