<script lang="ts">
  import Forces from '../Forces.svelte';
  import PlaceBadge from '../PlaceBadge.svelte';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import Check from '@lucide/svelte/icons/check';
  import type { Screen } from '../controller';
  import type { Tile } from '../board';
  import type { Place } from '../../engine/types';
  import { short, placeArt, where } from '../library';
  import { playable } from '../board';
  let {
    screen,
    tiles,
    selected,
    piece,
    overview = false,
    track,
    choose,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    piece?: string;
    overview?: boolean;
    track?: number;
    choose: (at: Place) => void;
  } = $props();
  let v = $derived(screen.view);
</script>

<div class={['board', { overview }]}>
  {#each tiles as tile (tile.at)}
    {@const at = tile.at}
    {@const tracked =
      track !== undefined && tile.people.some((p) => p.seat === track)}
    {@const on = !overview && playable(v, at, piece)}
    {@const locked = !overview && v.window === 'intention' && !on}
    <button
      class={[
        'place',
        {
          target: on,
          tracked,
          chosen: selected === at,
          active: tile.status === 'Actif',
          past: tile.status === 'Résolu' || tile.status === 'Ignoré',
        },
      ]}
      style:--track={tile.people.find((p) => p.seat === track)?.tone}
      style:--art={'url(' + placeArt(at, screen.theme) + ')'}
      aria-pressed={selected === at}
      aria-label={[
        at,
        where(at),
        tile.status,
        tile.champion ? tile.champion.name + ' remporte le lieu' : '',
        locked ? 'indisponible' : on ? 'accessible' : '',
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
    >
      <span class="top"
        ><b>{String(at).padStart(2, '0')}</b>
        {#if locked}<Lock size={13} />{:else if tile.status === 'Résolu'}<Check
            size={15}
          />{:else if tile.status === 'Actif'}<strong>Ronde</strong
          >{:else if tile.status === 'Ignoré'}<span>—</span>{/if}
      </span>
      {#if tile.champion}<PlaceBadge winner={tile.champion} />{/if}
      {#each tile.people as p (p.seat)}
        <span
          class={['presence', { marked: p.seat === track }]}
          style:--tone={p.tone}
          ><b class="ellipsis">{p.name}</b><strong><Forces {p} /></strong></span
        >
      {/each}
      <span class="label">{short(at)}</span>
    </button>
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    isolation: isolate;
  }
  .place {
    isolation: isolate;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: end;
    align-items: stretch;
    gap: 3px;
    min-height: clamp(64px, 8.85svh, 117px);
    padding: 21px 5px 5px;
    overflow: hidden;
    background: #272a3b;
    box-shadow: 0 2px 6px #0007;
    border: 1px solid #827256;
    border-radius: 7px;
    color: white;
  }
  .place:before,
  .place:after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
  }
  .place:before {
    background: var(--art) center/cover;
    transition: transform 0.19s;
  }
  .place:after {
    background: linear-gradient(
      #0508164a,
      transparent 35%,
      #090a15db 82%,
      #090a15
    );
  }
  .place:last-child {
    grid-column: 1/-1;
    min-height: 50px;
    justify-content: center;
    align-items: center;
    padding: 6px 26px;
  }
  .place:last-child:before {
    background-position: center 55%;
  }
  .place:last-child:after {
    background: linear-gradient(90deg, #0d0e1988, #1b0e2e77, #0d0e1988);
  }
  .place:last-child .presence {
    min-width: 42%;
  }
  .top {
    display: flex;
    gap: 3px;
    align-items: start;
    justify-content: space-between;
    position: absolute;
    top: 3px;
    left: 4px;
    right: 4px;
    color: #ffe4a0;
    pointer-events: none;
  }
  .top :global(svg),
  .top b,
  .top strong {
    background: #090b19e8;
    border-radius: 4px;
    padding: 2px 4px;
    font-size: 0.78rem;
  }
  .top :global(svg) {
    box-sizing: content-box;
    color: #fff4d9;
    padding: 3px;
  }
  .presence {
    font-size: 0.79rem;
    display: flex;
    align-items: center;
    gap: 4px;
    border-radius: 4px;
    color: var(--tone);
    background: #080b17ed;
    padding: 2px 4px;
    animation: arrive 0.18s;
  }
  .presence b {
    white-space: normal;
    overflow-wrap: anywhere;
    text-align: left;
  }
  .presence {
    flex-wrap: wrap;
  }
  .presence strong {
    margin-left: auto;
    color: white;
  }
  .label {
    font-weight: bold;
    font-size: clamp(0.84rem, 3.8vw, 1.05rem);
    text-shadow:
      0 1px 3px #000,
      0 1px 5px #000;
    overflow-wrap: anywhere;
  }
  .past:before,
  .place:has(.top :global(svg)):not(.chosen):before {
    filter: grayscale(0.52) brightness(0.65);
  }
  .target {
    border-color: var(--target);
  }
  .target .top b {
    color: var(--target);
  }
  .chosen,
  .active {
    outline: 2px solid var(--target);
    outline-offset: 1px;
    color: #aaffed;
    box-shadow: 0 0 14px #4cdac555;
    animation: flare 0.2s;
  }
  .chosen:before {
    transform: scale(1.09);
  }
  .active {
    outline-color: var(--accent);
    color: var(--gold);
  }
  .overview .place:not(:last-child) {
    min-height: clamp(70px, 12svh, 146px);
  }
  .overview .presence b {
    overflow-wrap: anywhere;
    white-space: normal;
    text-align: left;
  }
  .tracked {
    outline: 2px solid var(--track);
    outline-offset: 1px;
    box-shadow: 0 0 14px color-mix(in srgb, var(--track) 50%, transparent);
  }
  .marked {
    background: var(--tone);
    color: #080b17;
  }
  .marked strong {
    color: inherit;
  }
  .place:focus-visible {
    outline: 3px solid white;
    outline-offset: 1px;
  }
  @media (min-width: 650px) {
    .place {
      min-height: clamp(88px, 12svh, 136px);
      padding: 26px 8px 8px;
    }
    .presence {
      font-size: 0.9rem;
    }
    .label {
      font-size: 1.04rem;
    }
    .place:last-child {
      min-height: 68px;
    }
    .board {
      gap: 12px;
    }
    .top b {
      font-size: 0.94rem;
    }
  }
</style>
