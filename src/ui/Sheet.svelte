<script lang="ts">
  import type { Snippet } from 'svelte'
  import { fade, fly } from 'svelte/transition'
  import { ms } from './words'

  let { title, onclose, children }: { title: string; onclose: () => void; children: Snippet } = $props()

  let closer = $state<HTMLButtonElement>()
  let leaf = $state<HTMLElement>()

  $effect(() => {
    closer?.focus({ preventScroll: true })
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
    }
  })

  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape') return onclose()
    if (e.key !== 'Tab' || !leaf) return
    const stops = [...leaf.querySelectorAll<HTMLElement>('button:not(:disabled), summary, [href], [tabindex="0"]')]
    if (stops.length === 0) return e.preventDefault()
    const first = stops[0]
    const last = stops[stops.length - 1]
    const at = document.activeElement
    if (!leaf.contains(at)) {
      e.preventDefault()
      first.focus()
    } else if (e.shiftKey && at === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && at === last) {
      e.preventDefault()
      first.focus()
    }
  }
</script>

<svelte:window onkeydown={keys} />

<div class="veil" transition:fade|global={{ duration: ms(180) }} onclick={onclose} aria-hidden="true"></div>
<div class="sheet" role="dialog" aria-modal="true" aria-label={title} transition:fly|global={{ y: 70, duration: ms(260) }}>
  <div class="paper leaf" bind:this={leaf}>
    <header>
      <h1 class="display">{title}</h1>
      <button class="close caps" bind:this={closer} onclick={onclose}>Close</button>
    </header>
    <div class="inner">
      {@render children()}
    </div>
  </div>
</div>

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: var(--desk-deep);
    opacity: 0.72;
  }
  .sheet {
    position: fixed;
    inset: 0;
    z-index: 21;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 8px;
    pointer-events: none;
  }
  .leaf {
    pointer-events: auto;
    max-width: 31rem;
    margin: calc(14px + env(safe-area-inset-top)) auto 0;
    min-height: calc(100dvh - 14px);
    padding: 0 16px calc(28px + env(safe-area-inset-bottom));
    border-radius: 2px 2px 0 0;
  }
  header {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 -16px;
    padding: 8px 8px 8px 16px;
    background-color: var(--paper);
    background-image: var(--paper-light), var(--grain);
    border-bottom: 1px solid var(--ink);
    box-shadow: 0 3px 0 -2px var(--rule);
  }
  h1 {
    font-size: var(--step-2);
  }
  .close {
    min-width: 76px;
    min-height: 44px;
    padding: 0 14px;
    font-size: 1rem;
    text-align: center;
    box-shadow: inset 0 0 0 1px var(--ink);
    border-radius: 2px;
  }
  .inner {
    padding-top: 16px;
  }
</style>
