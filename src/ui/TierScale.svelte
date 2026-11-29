<script lang="ts">
  import type { Tier } from '../game'
  import Seal from './Seal.svelte'
  import { signed, TIER_WORDS } from './words'

  let { tier, strained = false }: { tier: Tier; strained?: boolean } = $props()

  const STEPS: Tier[] = [-3, -2, -1, 0, 1, 2, 3]
</script>

<div
  class="scale"
  role="img"
  aria-label="Stands at {signed(tier)} on the scale from −3 to +3: {TIER_WORDS[tier].short}{strained
    ? ', leaned on already'
    : ''}"
>
  {#each STEPS as step (step)}
    <span class="step" class:here={step === tier} class:zero={step === 0}>
      {#if step === tier}
        <Seal size={34} label={signed(step)} kind={step < 0 ? 'pitch' : step === 0 ? 'plain' : 'wax'} cracked={strained} />
      {:else}
        <span class="pip">{signed(step)}</span>
      {/if}
    </span>
  {/each}
</div>

<style>
  .scale {
    position: relative;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    align-items: center;
    height: 38px;
  }
  .scale::before {
    content: '';
    position: absolute;
    left: 7%;
    right: 7%;
    top: 50%;
    border-top: 1px solid var(--rule);
  }
  .step {
    position: relative;
    display: grid;
    place-items: center;
  }
  .pip {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--paper);
    border: 1px dashed var(--rule);
    font-size: 0.68rem;
    color: var(--ink-soft);
    font-variant-numeric: lining-nums;
  }
  .zero .pip {
    border-style: solid;
  }
</style>
