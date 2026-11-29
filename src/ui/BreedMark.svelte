<script lang="ts">
  import type { Breed } from '../game'
  import { DRAGON_PATH } from './words'

  let { breed, size = 34, egg = false }: { breed: Breed; size?: number; egg?: boolean } = $props()

  const BUILD: Record<Breed, { x: number; y: number }> = {
    winchester: { x: 0.7, y: 0.7 },
    greyling: { x: 0.82, y: 0.62 },
    greyCopper: { x: 0.9, y: 0.86 },
    yellowReaper: { x: 1, y: 1 },
  }
  const EGG: Record<Breed, number> = { winchester: 0.72, greyling: 0.76, greyCopper: 0.88, yellowReaper: 1 }
  let b = $derived(BUILD[breed])
</script>

{#if egg}
  <svg class="egg" width={size * 0.8} height={size} viewBox="0 0 32 40" aria-hidden="true">
    <g transform="translate(16 38) scale({EGG[breed]}) translate(-16 -38)">
      <path class="shell" d="M16 2C8.500 2 3 15 3 24a13 13 0 0 0 26 0C29 15 23.500 2 16 2Z" />
      {#if breed === 'yellowReaper'}
        <path class="spot" d="M9 18l3 2-2 3M21 14l2 3-3 1M14 28l3-1 1 3M22 25l2 2" />
      {:else if breed === 'greyCopper'}
        <path class="spot" d="M8 22c3-2 5 2 8 0s5 2 8 0M9 29c3-2 5 2 7 0s5 2 7 0" />
      {:else if breed === 'greyling'}
        <path class="spot" d="M11 16h.1M20 19h.1M14 25h.1M22 28h.1M10 29h.1M17 12h.1" />
      {:else}
        <path class="spot" d="M12 13c2 6 0 12 2 20M20 12c-1 7 2 13 0 21" />
      {/if}
    </g>
  </svg>
{:else}
  <svg class="dragon" width={size} height={size * 0.75} viewBox="0 0 64 48" aria-hidden="true">
    <path
      transform="translate(32 24) scale({b.x} {b.y}) translate(-32 -24)"
      d={DRAGON_PATH}
    />
  </svg>
{/if}

<style>
  svg {
    flex: none;
    display: block;
  }
  .dragon path {
    fill: currentColor;
  }
  .shell {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
  }
  .spot {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.6;
  }
</style>
