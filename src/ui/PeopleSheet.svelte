<script lang="ts">
  import { figureRead, type Figure, type GameState } from '../game'
  import Seal from './Seal.svelte'
  import Sheet from './Sheet.svelte'
  import TierScale from './TierScale.svelte'
  import { minus, ROLES, signed, still, STRAINED, TIER_WORDS, TIERS } from './words'

  let { s, onclose }: { s: GameState; onclose: () => void } = $props()

  const ORDER: Figure['role'][] = ['patron', 'admiralty', 'rival']
  let groups = $derived(ORDER.map((role) => ({ role, people: s.figures.filter((f) => f.role === role) })))

  const sentence = (line: string) => `${line.charAt(0).toUpperCase()}${line.slice(1)}${/[.!?]$/.test(line) ? '' : '.'}`

  function show(id: string) {
    document.getElementById(`figure-${id}`)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  }
</script>

<Sheet title="The people" {onclose}>
  <p class="intro">
    Where each of them stands with you, and so exactly what each will do. Nobody on this ladder acts by chance.
  </p>

  <ol class="ladder" aria-label="The standing scale, from +3 down to −3">
    {#each TIERS as tier (tier)}
      {@const here = s.figures.filter((f) => f.tier === tier)}
      <li class="rung" class:empty={here.length === 0} class:zero={tier === 0} class:against={tier < 0}>
        <span class="at">
          <Seal
            size={40}
            label={signed(tier)}
            kind={here.length === 0 ? 'blank' : tier < 0 ? 'pitch' : tier === 0 ? 'plain' : 'wax'}
          />
        </span>
        <span class="what">
          <span class="means">{TIER_WORDS[tier].long}</span>
          {#if here.length}
            <span class="who">
              {#each here as f (f.id)}
                <button class="name" onclick={() => show(f.id)}>
                  {f.name}{#if f.strained}<span class="lean" title="Leaned on already">
                      <span class="sr">, leaned on already</span><span aria-hidden="true">leaned on</span></span
                    >{/if}
                </button>
              {/each}
            </span>
          {/if}
        </span>
      </li>
    {/each}
  </ol>

  {#each groups as g (g.role)}
    {#if g.people.length}
      <section class="group">
        <h2 class="caps">{ROLES[g.role]}</h2>
        {#each g.people as f (f.id)}
          {@const read = figureRead(s, f.id)}
          <article class="person" id="figure-{f.id}">
            <h3 class="display">{f.name}</h3>
            <p class="title">{f.title}</p>
            <TierScale tier={f.tier} strained={f.strained} />
            <p class="meaning"><b>{signed(f.tier)}.</b> {minus(read.meaning)}</p>
            <p class="at-list"><span class="caps">At a list</span> {minus(read.atList)}</p>
            {#if f.strained}
              <p class="strain">
                <Seal size={22} cracked />
                <span>{STRAINED}</span>
              </p>
            {/if}
            <p class="blurb">{f.blurb}</p>
            {#if f.memory.length}
              <p class="caps remembers">{f.gender === 'f' ? 'She' : 'He'} remembers</p>
              <ul class="memory">
                {#each f.memory as line, i (i)}
                  <li class:grudge={line.startsWith('you ')}>{sentence(line)}</li>
                {/each}
              </ul>
            {/if}
          </article>
        {/each}
      </section>
    {/if}
  {/each}
</Sheet>

<style>
  .intro {
    font-style: italic;
    color: var(--ink-soft);
    font-size: 0.94rem;
    margin-bottom: 12px;
  }
  .ladder {
    position: relative;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--ink);
  }
  .ladder::before {
    content: '';
    position: absolute;
    left: 19px;
    top: 14px;
    bottom: 14px;
    border-left: 3px double var(--rule);
  }
  .rung {
    position: relative;
    display: flex;
    gap: 12px;
    align-items: flex-start;
    padding: 8px 0;
    border-bottom: 1px solid var(--rule-faint);
  }
  .rung:last-child {
    border-bottom: 0;
  }
  .rung.zero {
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--ink);
    margin-top: -1px;
  }
  .at {
    position: relative;
    background: var(--paper);
    border-radius: 50%;
  }
  .what {
    flex: 1;
    display: grid;
    gap: 4px;
    padding-top: 2px;
    min-width: 0;
  }
  .means {
    font-size: var(--step--1);
    line-height: 1.35;
    color: var(--ink-soft);
  }
  .who {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .name {
    min-height: 44px;
    padding: 4px 10px;
    font-weight: 700;
    font-size: 0.9rem;
    line-height: 1.2;
    border-radius: 2px;
    box-shadow: inset 0 0 0 1px var(--ink);
    background: var(--paper);
  }
  .against .name {
    background: var(--pitch);
    color: var(--paper);
    box-shadow: none;
  }
  .lean {
    display: block;
    font-weight: 400;
    font-style: italic;
    font-size: 0.78rem;
    color: var(--bad);
  }
  .group {
    margin-top: 26px;
  }
  .group h2 {
    font-size: 1.05rem;
    letter-spacing: 0.1em;
    text-align: center;
    padding-bottom: 6px;
    border-bottom: 3px double var(--ink);
  }
  .person {
    padding: 16px 0 18px;
    border-bottom: 1px solid var(--rule);
    scroll-margin-top: 70px;
  }
  .person:last-child {
    border-bottom: 0;
  }
  .person h3 {
    font-size: var(--step-2);
  }
  .title {
    font-style: italic;
    color: var(--ink-soft);
    font-size: 0.94rem;
    margin-bottom: 10px;
  }
  .meaning {
    margin-top: 8px;
    line-height: 1.4;
  }
  .at-list {
    margin-top: 6px;
    padding: 7px 10px 8px;
    font-size: 0.92rem;
    line-height: 1.42;
    background: var(--rule-faint);
    border-left: 3px solid var(--ink);
  }
  .at-list .caps {
    display: block;
    color: var(--ink-soft);
  }
  .strain {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 8px;
    padding: 8px 10px;
    font-size: var(--step--1);
    line-height: 1.35;
    color: var(--bad);
    box-shadow: inset 0 0 0 1px var(--bad);
    border-radius: 2px;
  }
  .blurb {
    margin-top: 10px;
    font-size: 0.94rem;
    line-height: 1.5;
    color: var(--ink-soft);
  }
  .remembers {
    margin-top: 12px;
    color: var(--ink-soft);
  }
  .memory {
    margin-top: 3px;
    font-size: 0.92rem;
    line-height: 1.4;
    display: grid;
  }
  .memory li {
    padding: 5px 0 5px 12px;
    border-left: 3px solid var(--good);
  }
  .memory li + li {
    margin-top: 3px;
  }
  .memory .grudge {
    border-left-color: var(--bad);
  }
</style>
