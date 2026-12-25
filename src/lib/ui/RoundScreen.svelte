<script lang="ts">
  import { resolve } from '$app/paths';
  import { tick, type Snippet } from 'svelte';
  import Menu from '@lucide/svelte/icons/menu';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import History from '@lucide/svelte/icons/history';
  import type { Screen } from './controller';
  import type { Tile } from './board';
  import type { Place } from '../engine/types';
  import { where } from './library';
  import { deities } from './deities';
  import { runes } from './setup';
  import BalanceTiles from './layouts/BalanceTiles.svelte';
  import GalleryTiles from './layouts/GalleryTiles.svelte';
  import Contest from './Contest.svelte';
  import Sheet from './Sheet.svelte';
  import Emblem from './Emblem.svelte';
  import PlaceSheet from './PlaceSheet.svelte';

  let {
    screen,
    tiles,
    open,
    children,
  }: {
    screen: Screen;
    tiles: Tile[];
    open?: (name: 'menu' | 'hand' | 'log') => void;
    children: Snippet;
  } = $props();
  let Tiles = $derived(
    screen.theme.layout === 'balance' ? BalanceTiles : GalleryTiles,
  );
  function locate(node: HTMLElement) {
    active = node;
    void tick().then(() => {
      if (node.isConnected) center();
    });
  }
  let active: HTMLElement;
  let gods = $state(false);
  let inspecting = $state<Place>();
  let inspected = $derived(tiles.find((t) => t.at === inspecting));
  function center() {
    const city = active.closest('.city');
    if (!city) return;
    const space = city.clientHeight - active.offsetHeight;
    city.scrollTop +=
      active.getBoundingClientRect().top -
      city.getBoundingClientRect().top -
      Math.max(10, space / 2);
  }
</script>

<main>
  <header class="line">
    <button class="fill" onclick={center} aria-label="Revenir au lieu actif"
      >Tour {screen.view.turn} · Résolution</button
    >
    <button class="gold" onclick={() => (gods = true)}>Dieux</button>
    {#if open}
      <button
        aria-label={'Ma main · ' + screen.view.hand.length}
        onclick={() => open?.('hand')}><Cards size={21} /></button
      >
      <button aria-label="Journal public" onclick={() => open?.('log')}
        ><History size={21} /></button
      >
      <button aria-label="Menu" onclick={() => open?.('menu')}
        ><Menu size={22} /></button
      >
    {:else}
      <a class="gold" href={resolve('/')}>Accueil</a>
    {/if}
  </header>
  <div class="city scroll">
    <Tiles
      {screen}
      {tiles}
      expandedAt={screen.view.contest?.at}
      choose={(n) => (inspecting = n)}
    >
      {#snippet expanded(tile)}
        <div {@attach locate}>
          <Contest {screen} {tile} inspect={() => (inspecting = tile.at)} />
          {@render children()}
        </div>
      {/snippet}
    </Tiles>
  </div>
</main>
{#if inspected}
  <Sheet title={where(inspected.at)} close={() => (inspecting = undefined)}
    ><PlaceSheet {screen} tile={inspected} /></Sheet
  >
{:else if gods}
  <Sheet title="Emblèmes des dieux" close={() => (gods = false)}>
    <p>La couleur des jetons identifie le joueur.</p>
    <div class="gods">
      {#each runes as rune (rune)}
        <div class="line"><Emblem {rune} />{deities[rune]}</div>
      {/each}
    </div>
  </Sheet>
{/if}

<style>
  main {
    height: 100dvh;
    max-width: 740px;
    margin: auto;
    display: flex;
    flex-direction: column;
    padding-top: env(safe-area-inset-top);
  }
  .city {
    min-height: 0;
    padding: 10px 10px max(10px, env(safe-area-inset-bottom));
    overflow-anchor: none;
  }
  header {
    padding: 2px 10px;
    gap: 0;
    flex: none;
    font-size: 0.9rem;
    background: #111219;
  }
  header {
    border-bottom: 1px solid var(--line);
  }
  header .fill {
    justify-content: start;
    font-weight: bold;
  }
  .gods {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
    gap: 14px 6px;
    margin-top: 18px;
    color: var(--gold);
  }
  @media (max-width: 365px) {
    header {
      font-size: 0.8rem;
      padding-inline: 5px;
    }
    .city {
      padding-inline: 7px;
    }
  }
</style>
