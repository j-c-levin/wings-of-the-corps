<script lang="ts">
  import { DRAGON_PATH } from './words'

  let {
    size = 40,
    label = '',
    kind = 'wax',
    cracked = false,
    mark = false,
  }: {
    size?: number
    label?: string
    kind?: 'wax' | 'pitch' | 'plain' | 'blank'
    cracked?: boolean
    mark?: boolean
  } = $props()
</script>

<svg class="seal {kind}" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
  {#if kind === 'blank'}
    <circle cx="24" cy="24" r="15" class="impress" />
  {:else}
    <path
      class="blob"
      d="M24 2.5c4.2-.6 7 2.300 10.600 3.600 3.500 1.300 7.300 1.700 8.700 5.400 1.300 3.400-.5 6.300.4 9.900.9 3.700 3.400 6.700 1.300 10.300-2 3.400-5.800 3.300-8.300 6-2.600 2.800-3.300 6.700-7.300 7.600-3.700.8-6.200-2-9.900-2.200-3.900-.2-7.300 1.900-10.500-.6-3-2.400-2.300-6.100-4.100-9.300C4 30 .9 27.700 1.500 23.700c.6-3.700 3.900-5 5.500-8.200 1.700-3.400.9-7.300 4.200-9.500 3.100-2.100 6.300-.5 9.800-1.500 1.100-.3 2-.9 3-2Z"
    />
    <path class="shine" d="M11.500 17.500C13.500 12 18 8.500 23.500 7.800" />
    <circle cx="24" cy="24" r="14.500" class="ring" />
    {#if mark}
      <path
        class="device"
        transform="translate(10.600 13.900) scale(.42)"
        d={DRAGON_PATH}
      />
    {/if}
    {#if cracked}
      <path class="crack" d="M35 4.500l-2.500 6 5 3.500-2 5.500 6 2.500" />
    {/if}
  {/if}
  {#if label}
    <text x="24" y="24" text-anchor="middle" dominant-baseline="central" class="label">{label}</text>
  {/if}
</svg>

<style>
  .seal {
    flex: none;
    display: block;
    overflow: visible;
  }
  .blob {
    fill: var(--wax);
    filter: drop-shadow(0 1px 1px #00000055);
  }
  .pitch .blob {
    fill: var(--pitch);
  }
  .shine {
    fill: none;
    stroke: var(--wax-shine);
    stroke-width: 1.6;
    stroke-linecap: round;
    opacity: 0.55;
  }
  .plain .blob {
    fill: var(--paper-shade);
    stroke: var(--ink);
    stroke-width: 1;
  }
  .plain .shine {
    stroke: none;
  }
  .plain .ring {
    stroke: var(--ink);
    opacity: 0.45;
  }
  .plain .label {
    fill: var(--ink);
  }
  .pitch .shine {
    stroke: var(--paper);
    opacity: 0.25;
  }
  .ring {
    fill: none;
    stroke: var(--wax-deep);
    stroke-width: 1.4;
    opacity: 0.8;
  }
  .pitch .ring {
    stroke: var(--paper);
    opacity: 0.3;
  }
  .device {
    fill: var(--wax-deep);
    opacity: 0.85;
  }
  .crack {
    fill: none;
    stroke: var(--paper);
    stroke-width: 1.8;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .impress {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1;
    stroke-dasharray: 2 3;
    opacity: 0.4;
  }
  .label {
    font-family: var(--font-text);
    font-weight: 700;
    font-size: 17px;
    fill: var(--paper);
    font-variant-numeric: lining-nums;
  }
  .blank .label {
    fill: var(--ink);
    opacity: 0.5;
    font-size: 15px;
    font-weight: 400;
  }
</style>
