<script lang="ts">
  import { BREED_NAMES, type Dragon } from '../game'
  import BreedMark from './BreedMark.svelte'

  let { dragon, captain, onward }: { dragon: Dragon; captain: string; onward: () => void } = $props()
</script>

<article class="paper card hatching">
  <p class="caps head">The hatching</p>

  <div class="scene" aria-hidden="true">
    <span class="rise"><BreedMark breed={dragon.breed} size={150} /></span>
    <svg class="egg" viewBox="0 0 120 150" width="120" height="150">
      <path class="half low" d="M10.600 88L25 78l13 12 14-14 14 14 14-13 14 12 15.400-3c.400 3 .600 6 .600 9a50 50 0 0 1-100 0c0-2.400.200-4.700.600-7Z" />
      <path class="half top" d="M10.600 88C13 55 32 5 60 5s47 50 49.400 81L94 89 80 77 66 90 52 76 38 90 25 78Z" />
    </svg>
  </div>

  <div class="words">
    <h1 class="display" tabindex="-1" data-head>{dragon.name}</h1>
    <p class="breed">A {BREED_NAMES[dragon.breed]}, {dragon.temper} from the first breath.</p>
    <p class="took">
      The hatchling looks the company over, passes by the hopeful and the well-connected, and speaks to
      <b>{captain}</b>, who is a captain from this moment.
    </p>
  </div>

  <div class="options">
    <button class="btn" onclick={onward}>Read the account</button>
  </div>
</article>

<style>
  .hatching {
    text-align: center;
    overflow: hidden;
  }
  .head {
    color: var(--ink-soft);
  }
  .scene {
    position: relative;
    height: 196px;
    margin-top: 6px;
    display: grid;
    place-items: end center;
  }
  .egg {
    position: relative;
    overflow: visible;
    animation: wobble 0.7s ease-in-out both;
    transform-origin: 50% 100%;
  }
  .half {
    fill: var(--paper-shade);
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
  .top {
    transform-box: fill-box;
    transform-origin: 0% 100%;
    animation: lift 0.6s 0.7s cubic-bezier(0.3, 0.8, 0.3, 1) both;
  }
  .rise {
    position: absolute;
    left: 50%;
    bottom: 30px;
    margin-left: -75px;
    color: var(--ink);
    animation: rise 0.8s 0.85s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .words {
    animation: land 0.5s 1.35s ease-out both;
  }
  h1 {
    font-size: var(--step-4);
    margin-top: 10px;
  }
  .breed {
    font-style: italic;
    font-size: var(--step-1);
    margin-top: 2px;
  }
  .took {
    margin-top: 12px;
    text-align: left;
  }

  @keyframes wobble {
    0%,
    100% {
      transform: rotate(0);
    }
    25% {
      transform: rotate(-4deg);
    }
    55% {
      transform: rotate(4deg);
    }
    80% {
      transform: rotate(-2deg);
    }
  }
  @keyframes lift {
    to {
      transform: translate(-50px, -26px) rotate(-58deg);
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(46px) scale(0.3);
    }
    to {
      opacity: 1;
      transform: translateY(-8px) scale(1);
    }
  }
</style>
