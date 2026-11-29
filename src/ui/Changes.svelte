<script lang="ts">
  import type { Change } from '../game'
  import { minus } from './words'

  let {
    changes,
    stacked = false,
    landing = false,
    empty = '',
  }: { changes: Change[]; stacked?: boolean; landing?: boolean; empty?: string } = $props()

  const SAID = { good: 'For you', bad: 'Against you', neutral: 'Note' }
</script>

{#if changes.length}
  <span class="changes" class:stacked class:landing role="list">
    {#each changes as c, i (i)}
      <span class="item {c.tone}" style:--i={i} role="listitem">
        <svg class="mark" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
          {#if c.tone === 'good'}
            <path d="M6 1l5 9.500H1Z" />
          {:else if c.tone === 'bad'}
            <path d="M6 11L1 1.500h10Z" />
          {:else}
            <path class="open" d="M6 2l4 4-4 4-4-4Z" />
          {/if}
        </svg>
        <span class="sr">{SAID[c.tone]}:</span>
        <span class="what"><b>{c.label}</b> {minus(c.detail)}</span>
      </span>
    {/each}
  </span>
{:else if empty}
  <span class="none">{empty}</span>
{/if}

<style>
  .changes {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    font-size: var(--step--1);
    line-height: 1.45;
  }
  .stacked {
    flex-direction: column;
    gap: 6px;
    font-size: 0.94rem;
  }
  .item {
    display: flex;
    align-items: baseline;
    gap: 6px;
    color: var(--ink);
  }
  .mark {
    flex: none;
    transform: translateY(1px);
    fill: var(--ink-soft);
  }
  .good .mark {
    fill: var(--good);
  }
  .bad .mark {
    fill: var(--bad);
  }
  .open {
    fill: none;
    stroke: var(--ink-soft);
    stroke-width: 1.4;
  }
  .good {
    color: var(--good);
  }
  .bad {
    color: var(--bad);
  }
  b {
    font-weight: 700;
  }
  .landing .item {
    animation: land 0.3s ease-out both;
    animation-delay: calc(0.25s + var(--i) * 0.09s);
  }
  .none {
    display: block;
    font-size: var(--step--1);
    font-style: italic;
    color: var(--ink-soft);
  }
</style>
