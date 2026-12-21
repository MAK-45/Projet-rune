<script lang="ts">
  import type { Snippet } from 'svelte';
  import Forces from '../Forces.svelte';
  import PlaceBadge from '../PlaceBadge.svelte';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import Priest from '@lucide/svelte/icons/user-round';
  import Coins from '@lucide/svelte/icons/coins';
  import Crowd from '@lucide/svelte/icons/users-round';
  import Crown from '@lucide/svelte/icons/crown';
  import Altar from '@lucide/svelte/icons/landmark';
  import Spark from '@lucide/svelte/icons/sparkle';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Arrow from '@lucide/svelte/icons/arrow-right';
  import type { Screen } from '../controller';
  import type { Place } from '../../engine/types';
  import { placeArt, where } from '../library';
  import { playable, type Tile } from '../board';
  import { effects } from '../descriptions';

  const bonuses = {
    1: [Cards, 'Piocher 1 Miracle'],
    2: [Arrow, 'Déplacer un Prêtre'],
    3: [Priest, '+1 Fidèle'],
    4: [Crown, 'Suprématie'],
    5: [Priest, 'Recruter ou améliorer'],
    6: [Coins, '+6 Pièces'],
    7: [Altar, 'Construire un Autel'],
    8: [Spark, 'Améliorer un Prêtre'],
    9: [Crowd, 'Recruter des Fidèles'],
    10: [Cards, 'Choisir 1 Privilège'],
    11: [Cards, 'Choisir 1 Intrigue'],
    12: [Crowd, '+1 Foule'],
    13: [Spark, 'Invocation'],
  } as const;

  let {
    screen,
    tiles,
    selected,
    track,
    choose,
    expanded,
    expandedAt,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    track?: number;
    expanded?: Snippet<[Tile]>;
    expandedAt?: Place;
    choose: (at: Place) => void;
  } = $props();
</script>

<div class={['gallery', { compact: !!expanded }]}>
  {#each tiles as tile (tile.at)}
    {@const at = tile.at}
    {@const interactive = !expanded || selected !== undefined}
    {@const legal = interactive && playable(screen.view, at)}
    {@const locked = interactive && !!tile.placement && !legal}
    {@const Bonus = bonuses[at][0]}
    {@const tracked = tile.people.find((p) => p.seat === track)}
    {#if expanded && at === expandedAt}
      <div class="expanded" data-at={at}>{@render expanded(tile)}</div>
    {:else}
      <button
        data-at={at}
        class={[
          'tile',
          {
            locked,
            active: selected === at || tile.status === 'Actif',
            tracked: !!tracked,
            past: tile.status === 'Résolu' || tile.status === 'Ignoré',
            target: legal && !tile.placement,
          },
        ]}
        style:--art={'url(' + placeArt(at, screen.theme) + ')'}
        style:--track={tracked?.tone}
        aria-pressed={selected === at}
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
      >
        <span class="number">{at}</span>
        {#if locked && tile.placement}
          <span class="gate"
            ><Lock
              size={14}
            />{#if tile.placement.minimum > tile.placement.followers}{tile
                .placement.minimum}<Priest size={14} />{/if}</span
          >
        {:else if tile.status !== 'À venir'}
          <span class="gate">{tile.status}</span>
        {/if}
        {#if tile.champion}<PlaceBadge winner={tile.champion} />{/if}
        <span class="forces">
          {#each tile.people as p (p.seat)}
            <span
              class="chip"
              style:--tone={p.tone}
              title={p.name + ' · ' + p.description}
            >
              <b>{p.name}</b>
              <Forces {p} discs total />
            </span>
          {/each}
        </span>
        <span class="caption">
          <span class="name">{where(at)}</span>
          <span class="bonus"><Bonus size={16} />{bonuses[at][1]}</span>
        </span>
      </button>
    {/if}
  {/each}
</div>

<style>
  .gallery {
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: clamp(8px, 1vw, 14px);
  }
  .tile {
    position: relative;
    isolation: isolate;
    flex-direction: column;
    align-items: stretch;
    justify-content: end;
    border: 1px solid #806642;
    border-radius: 11px;
    background: var(--surface);
    min-height: clamp(142px, calc((100dvh - 370px) / 3), 255px);
    padding: 48px clamp(9px, 1.35cqw, 18px) 13px;
    text-align: left;
    overflow: hidden;
    gap: 6px;
  }
  .tile:before,
  .tile:after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
  }
  .tile:before {
    background: var(--art) center 43% / cover;
    transition: transform 0.18s;
  }
  .tile:after {
    background: linear-gradient(
      #05061235,
      transparent 28%,
      #090a10bb 70%,
      #090a10 100%
    );
  }
  .number,
  .gate {
    position: absolute;
    top: 10px;
    background: #101018eb;
    border: 1px solid #bba06a;
    border-radius: 50%;
    min-width: 29px;
    min-height: 29px;
    display: flex;
    align-items: center;
    justify-content: center;
    font: 1.07rem var(--title);
    color: #ffe4ad;
    left: 10px;
  }
  .gate {
    left: auto;
    right: 9px;
    gap: 4px;
    padding: 0 7px;
    border-radius: 6px;
    color: #dedde1;
    border-color: #69696c;
    font: 0.83rem var(--body);
  }
  .locked,
  .past {
    border-color: #414045;
    color: #d4d3d9;
  }
  .locked:before,
  .past:before {
    filter: grayscale(0.52) brightness(0.65);
  }
  .locked .number {
    color: #ddd;
    border-color: #888;
  }
  .tile:hover:before {
    transform: scale(1.055);
  }
  .tile:hover,
  .tile.active,
  .tracked,
  .target {
    border-color: var(--track, var(--gold));
    box-shadow: 0 0 0 1px var(--track, var(--gold));
  }
  .name {
    font: clamp(1.03rem, 2.1cqw, 1.5rem) var(--title);
    text-shadow: 0 1px 5px #000;
    overflow-wrap: anywhere;
  }
  .bonus,
  .forces {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .bonus {
    color: #e3e1dd;
    margin-top: 4px;
    font-size: clamp(0.78rem, 1.45cqw, 0.95rem);
    line-height: 1.2;
  }
  .bonus :global(svg) {
    color: var(--gold);
  }
  .forces {
    flex-wrap: wrap;
    gap: 5px;
  }
  .chip {
    color: white;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border: 1px solid var(--tone);

    min-width: 35px;
    padding: 5px;
    box-shadow:
      0 2px 6px #000b,
      inset 0 0 0 2px #14141c70;
    text-shadow: 0 1px 3px #000;
    font-weight: bold;
    --disc: 26px;
    flex-wrap: wrap;
    max-width: 100%;
    border-radius: 7px;
    background: #0b0c13e8;
  }
  .chip b {
    min-width: 0;
    color: var(--tone);
    overflow-wrap: anywhere;
    font-size: 0.77rem;
  }
  .gallery:not(.compact) .tile:last-child {
    grid-column: 1/-1;
    flex-direction: row-reverse;
    align-items: center;
    justify-content: space-between;
    padding: 10px 91px 10px 55px;
    min-height: 74px;
  }
  .gallery:not(.compact) .tile:last-child:after {
    background: linear-gradient(90deg, #090a10ec, #090a1038 72%, #090a1088);
  }
  .gallery:not(.compact) .tile:last-child :is(.number, .gate) {
    top: 50%;
    transform: translateY(-50%);
  }
  @container (max-width:760px) {
    .tile {
      grid-column: span 2;
      min-height: 145px;
    }
  }
  @container (max-width:460px) {
    .tile {
      min-height: 132px;
      padding: 40px 8px 9px;
    }
    .number,
    .gate {
      top: 7px;
      min-width: 25px;
      min-height: 25px;
    }
    .number {
      left: 7px;
      font-size: 1rem;
    }
    .gate {
      right: 7px;
      padding: 0 5px;
    }
    .gallery:not(.compact) .tile:last-child {
      padding: 10px 72px 10px 42px;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
    }
    .bonus {
      font-size: 0.76rem;
      gap: 4px;
    }
    .bonus :global(svg) {
      width: 14px;
    }
    .chip {
      font-size: 0.9rem;
    }
  }

  .expanded {
    grid-column: 1/-1;
    min-width: 0;
    border: 2px solid var(--target);
    border-radius: 15px;
    overflow: hidden;
    background: var(--surface);
  }
  .compact:not(:has(.expanded)) .tile:last-child:nth-child(odd) {
    grid-column: 1/-1;
  }
  .compact .tile {
    min-height: 96px;
    padding: 38px 7px 8px;
    gap: 4px;
  }
  .compact .tile:nth-child(odd):has(+ .expanded),
  .compact:has(.expanded:nth-child(even)) .tile:last-child {
    grid-column: 1/-1;
  }
  .compact .bonus {
    display: none;
  }
  .compact .chip {
    padding: 2px 4px;
    gap: 5px;
    font-size: 0.8rem;
  }
  .compact .forces {
    flex-direction: column;
    align-items: start;
  }
  .compact .name {
    font-weight: bold;
  }
</style>
