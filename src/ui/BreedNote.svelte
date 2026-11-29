<script lang="ts">
  import { breedView, type Breed } from '../game'
  import BreedMark from './BreedMark.svelte'

  let {
    breed,
    mark = true,
    egg = false,
    brief = false,
    count = 1,
    lead = '',
  }: { breed: Breed; mark?: boolean; egg?: boolean; brief?: boolean; count?: number; lead?: string } = $props()

  let v = $derived(breedView(breed))
</script>

<span class="breed-note">
  {#if mark}
    <span class="pic"><BreedMark {breed} {egg} size={egg ? 30 : 40} /></span>
  {/if}
  <span class="text">
    <span class="name" class:lead={lead !== ''}>{lead} <b>{v.name}</b>, {v.role}{count > 1 ? `; ${count} eggs` : ''}</span>
    {#if !brief}
      <span class="gloss">{v.note}</span>
    {/if}
  </span>
</span>

<style>
  .breed-note {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    text-align: left;
  }
  .pic {
    flex: none;
    display: grid;
    place-items: center;
    width: 42px;
    padding-top: 3px;
  }
  .text {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .name {
    line-height: 1.3;
  }
  .name.lead {
    font-size: 1.02rem;
  }
  .gloss {
    font-size: var(--step--1);
    line-height: 1.42;

  }
</style>
