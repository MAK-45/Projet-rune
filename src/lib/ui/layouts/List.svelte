<script lang="ts">
  import Forces from '../Forces.svelte';
  import PlaceBadge from '../PlaceBadge.svelte';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import Chevron from '@lucide/svelte/icons/chevron-right';
  import {
    placementWarning,
    playable,
    atAction,
    projection,
    type Tile,
  } from '../board';
  import type { Screen } from '../controller';
  import type { Place } from '../../engine/types';
  import { vignette } from './atlas';
  import { where } from '../library';
  import { effects } from '../descriptions';
  let {
    screen,
    tiles,
    selected,
    piece,
    track,
    choose,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    piece?: string;
    track?: number;
    choose: (at: Place) => void;
  } = $props();
  let v = $derived(screen.view);
  function reveal(node: HTMLElement) {
    node.scrollIntoView({ block: 'nearest' });
  }
</script>

<div>
  {#each tiles as tile (tile.at)}
    {@const at = tile.at}
    {@const open = selected === at}
    {@const legal = playable(v, at, piece)}
    {@const locked = v.window === 'intention' && !legal}
    {@const action = open && atAction(v.options, at, piece)}
    {@const impact = action && projection(v, action)}
    <button
      data-at={at}
      class={['row', { open, legal, locked }]}
      aria-pressed={open}
      aria-label={[
        at,
        where(at),
        tile.status,
        tile.champion ? tile.champion.name + ' remporte le lieu' : '',
        locked ? 'indisponible' : legal ? 'accessible' : '',
        effects['L' + at],
        ...tile.people.map(
          (p) =>
            p.name +
            ' influence ' +
            p.influence +
            ' · ' +
            p.description +
            (p.hasAltar ? ' avec autel' : ''),
        ),
      ].join(' ')}
      onclick={() => choose(at)}
      {@attach open ? reveal : undefined}
    >
      <span class="engraving" style={vignette(at)}></span>
      <b class="number">{String(at).padStart(2, '0')}</b>
      <span class="copy">
        <strong>{where(at)}</strong>
        <span class="muted">{effects['L' + at]}</span>
        {#if locked}<span class="gold">{placementWarning(tile)}</span>{/if}
        {#if tile.champion}<PlaceBadge winner={tile.champion} />{/if}
        {#if tile.status !== 'À venir'}<b class="gold">{tile.status}</b>{/if}
      </span>
      {#if locked}<Lock size={16} />{:else}<Chevron size={18} />{/if}
      {#if tile.people.length || impact}
        <span class="forces line wrap">
          {#each tile.people as p (p.seat)}<b
              class={{ tracked: p.seat === track }}
              style:color={p.tone}>{p.name} <Forces {p} /></b
            >{/each}
          {#if impact}<b class="aqua">Vous {impact.from} → {impact.to}</b>{/if}
        </span>
      {/if}
      {#if open}<span class="more">Voir la fiche ›</span>{/if}
    </button>
  {/each}
</div>

<style>
  .tracked {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  .row {
    width: 100%;
    display: grid;
    grid-template-columns: 28px 44px minmax(0, 1fr) 18px;
    gap: 6px 9px;
    padding: 10px 5px;
    text-align: left;
    border-bottom: 1px solid var(--line);

    position: relative;
  }
  .number {
    font: 700 1.17rem var(--title);
    color: var(--accent);
    grid-row: 1;
    grid-column: 1;
  }
  .engraving {
    width: 44px;
    height: 44px;
    object-fit: cover;
    border-radius: 50%;
    border: 1px solid var(--border);
    grid-column: 2;
    grid-row: 1;
    box-shadow: inset 0 0 0 2px var(--base);
  }
  .copy {
    display: grid;
    gap: 3px;
    grid-column: 3;
    line-height: 1.24;
  }
  strong {
    font: 700 1.12rem var(--title);
  }
  .legal strong,
  .more {
    color: var(--target);
  }
  .forces,
  .more {
    grid-column: 1/-1;
    overflow-wrap: anywhere;
    font-size: 0.95rem;
  }
  .forces {
    border-top: 1px dotted var(--border);
    padding-top: 6px;
  }
  .open {
    border: 2px solid var(--target);
    border-radius: 8px;
    overflow: hidden;
    padding: 0 10px 10px;
    background: var(--ink);
    animation: arrive 0.18s;
  }
  .open .engraving {
    width: calc(100% + 20px);
    margin: 0 -10px;
    height: clamp(72px, 13svh, 150px);
    border: 0;
    border-radius: 0;
    grid-column: 1/-1;
  }
  .open .number {
    position: absolute;
    z-index: 1;
    top: 8px;
    left: 0;
    padding: 5px 9px;
    border-radius: 4px;
    color: var(--ink);
    background: var(--target);
  }
  .open .copy {
    grid-column: 1/4;
    grid-row: 2;
  }
  .open strong {
    font-size: 1.32rem;
    color: var(--target);
  }
  .more {
    font-weight: bold;
  }
</style>
