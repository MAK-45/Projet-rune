<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import Chevron from '@lucide/svelte/icons/chevron-right';
  import { playable, atAction, projection, type Tile } from '../board';
  import type { Screen } from '../controller';
  import type { Place } from '../../engine/types';
  import { vignette } from './atlas';
  import { where, data } from '../library';
  import { effects } from '../descriptions';
  let {
    screen,
    tiles,
    selected,
    piece,
    choose,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    piece?: string;
    choose: (at: Place) => void;
  } = $props();
  let v = $derived(screen.view);
  const rows = new SvelteMap<number, HTMLElement>();
  const groups = [
    [1, 3],
    [4, 6],
    [7, 9],
    [10, 13],
  ];
  function jump(first: number) {
    const row = rows.get(first);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'start' });
  }
  function register(at: number, open: boolean) {
    return (node: HTMLElement) => {
      rows.set(at, node);
      if (open) node.scrollIntoView({ block: 'nearest' });
      return () => {
        rows.delete(at);
      };
    };
  }
</script>

<nav aria-label="Aller aux lieux">
  {#each groups as [first, last] (first)}
    <button
      class={selected && selected >= first && selected <= last
        ? 'primary'
        : 'secondary'}
      onclick={() => jump(first)}>{first} – {last}</button
    >
  {/each}
</nav>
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
        locked ? 'indisponible' : legal ? 'accessible' : '',
        effects['L' + at],
        ...tile.people.map((p) => p.name + ' influence ' + p.influence),
      ].join(' ')}
      onclick={() => choose(at)}
      {@attach register(at, open)}
    >
      <span class="engraving" style={vignette(at)}></span>
      <b class="number">{String(at).padStart(2, '0')}</b>
      <span class="copy">
        <strong>{where(at)}</strong>
        <span class="muted">{effects['L' + at]}</span>
        {#if locked}<span class="gold"
            >Pose indisponible · Seuil {data.places[at].minFollowers} Fidèles</span
          >{/if}
        {#if tile.status !== 'À venir'}<b class="gold">{tile.status}</b>{/if}
      </span>
      {#if locked}<Lock size={16} />{:else}<Chevron size={18} />{/if}
      {#if tile.people.length || impact}
        <span class="forces line wrap">
          {#each tile.people as p (p.seat)}<b style:color={p.tone}
              >{p.symbol} {p.name} {p.influence}</b
            >{/each}
          {#if impact}<b class="aqua">Vous {impact.from} → {impact.to}</b>{/if}
        </span>
      {/if}
      {#if open}<span class="more">Voir la fiche ›</span>{/if}
    </button>
  {/each}
</div>

<style>
  nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--base);
    padding: 6px 0;
    border-bottom: 1px solid var(--line);
  }
  nav button {
    padding-inline: 1px;
  }
  .row {
    width: 100%;
    display: grid;
    grid-template-columns: 28px 44px minmax(0, 1fr) 18px;
    gap: 6px 9px;
    padding: 10px 5px;
    text-align: left;
    border-bottom: 1px solid var(--line);
    scroll-margin-top: 68px;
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
