<script lang="ts">
  import type { Snippet } from 'svelte';
  import Forces from '../Forces.svelte';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import type { Place } from '../../engine/types';
  import type { Screen } from '../controller';
  import { type Tile, type projection, playable } from '../board';
  import { where } from '../library';
  import { colors } from '../setup';
  import { deities } from '../deities';
  import { marks, abbreviated, numberLabel } from './balance';

  let {
    screen,
    tiles,
    selected,
    choose,
    track,
    expanded,
    expandedAt,
    forecasts,
    person,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    track?: number;
    choose: (at: Place) => void;
    expanded?: Snippet<[Tile]>;
    expandedAt?: Place;
    forecasts?: Map<Place, ReturnType<typeof projection>>;
    person?: (seat: number) => void;
  } = $props();

  let v = $derived(screen.view);
  let columns = $derived(
    v.players.map((p, seat) => ({
      seat,
      ...colors[p.color],
      name: deities[p.rune],
    })),
  );
  let max = $derived(
    Math.max(
      5,
      ...tiles.flatMap((t) => [
        forecasts?.get(t.at)?.to ?? 0,
        ...t.people.map((p) => p.influence),
      ]),
    ),
  );
</script>

<div
  class={['comparison', { many: columns.length > 3 }]}
  style:--count={columns.length}
>
  <div class="columns labels">
    <span class="caption">Lieu</span>
    {#each columns as c (c.seat)}
      {@const name =
        screen.names[c.seat] +
        ' · ' +
        c.name +
        ' · ' +
        v.players[c.seat].power +
        ' PD'}
      {#snippet heading()}
        <b style:color={c.tone}>{c.symbol}</b>
        <span class="long">{c.name}</span>
        <span class="short"
          >{person && c.seat === v.seat ? 'Vous' : c.name.slice(0, 3)}</span
        >
      {/snippet}
      {#if person}
        <button title={name} aria-label={name} onclick={() => person?.(c.seat)}
          >{@render heading()}</button
        >
      {:else}
        <span title={name} aria-label={name}>{@render heading()}</span>
      {/if}
    {/each}
    <span class="caption">{forecasts ? 'Prévision' : 'État'}</span>
  </div>
  {#each tiles as tile (tile.at)}
    {@const at = tile.at}
    {@const impact = forecasts?.get(at)}
    {@const locked = !!forecasts && !impact}
    {@const status = impact
      ? impact.lead
        ? 'En tête'
        : 'Devancé'
      : locked
        ? tile.placement && tile.placement.minimum > tile.placement.followers
          ? 'Accès ' + tile.placement.minimum
          : 'Bloqué'
        : tile.champion
          ? '✓ ' + tile.champion.name
          : playable(v, at) && !tile.placement
            ? 'Cible'
            : tile.status}
    <button
      class={[
        'columns lane',
        {
          active: at === selected || at === expandedAt,
          tracked: tile.people.some((p) => p.seat === track),
          locked,
        },
      ]}
      data-at={at}
      aria-pressed={at === selected || at === expandedAt}
      aria-label={[
        at,
        where(at),
        status,
        tile.champion ? tile.champion.name + ' remporte le lieu' : '',
        ...tile.people.map(
          (p) => p.name + ' influence ' + p.influence + ' · ' + p.description,
        ),
        impact ? 'Influence prévue ' + impact.to : '',
      ].join(' ')}
      onclick={() => choose(at)}
    >
      <span class="location">
        <span class="caption">{numberLabel(at)}</span>
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"><path d={marks[at - 1]} /></svg
        >
        <span class="long">{where(at)}</span>
        <span class="short">{abbreviated[at - 1]}</span>
      </span>
      {#each columns as c (c.seat)}
        {@const presence = tile.people.find((p) => p.seat === c.seat)}
        {@const current = presence?.influence ?? 0}
        {@const after = c.seat === v.actor ? impact?.to : undefined}
        {@const value = after ?? current}
        <span class="cell" style:--tone={c.tone} title={presence?.description}>
          <span class="score">
            <span class="bar">
              <i style:width={(Math.min(current, value) / max) * 100 + '%'}></i>
              {#if value > current}<i
                  class="stripe"
                  style:width={((value - current) / max) * 100 + '%'}
                ></i>{/if}
            </span>
            <b class={{ projected: after !== undefined }}
              >{value || (presence ? '0' : '–')}</b
            >
          </span>
          {#if presence && (presence.parts.length > 1 || presence.hasAltar || presence.parts.some((p) => p.stake))}
            <span class="parts"><Forces p={presence} /></span>
          {/if}
        </span>
      {/each}
      <span
        class={[
          'status',
          { win: impact?.lead || tile.champion, loss: impact && !impact.lead },
        ]}
      >
        {#if locked}<Lock size={13} />{/if}{status}
      </span>
    </button>
    {#if expanded && at === expandedAt}
      <div class="expanded">{@render expanded(tile)}</div>
    {/if}
  {/each}
</div>

<style>
  .comparison {
    container-type: inline-size;
    font-size: 14px;
  }
  .columns {
    display: grid;
    grid-template-columns:
      minmax(178px, 1.9fr) repeat(var(--count), minmax(0, 1fr))
      minmax(100px, 1.1fr);
    align-items: center;
    gap: 12px;
    padding: 0 12px;
    text-align: left;
  }
  .labels {
    position: sticky;
    top: 0;
    background: var(--base);
    z-index: 1;
    border-top: 2px solid var(--text);
    border-bottom: 1px solid var(--border);
    min-height: 44px;
  }
  .labels :is(button, span),
  .location,
  .score {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 6px;
    justify-content: start;
    font-weight: bold;
  }
  .labels button {
    min-height: 44px;
  }
  .labels button:hover {
    text-decoration: underline;
  }
  .labels b {
    font-size: 17px;
  }
  .labels .caption:last-child,
  .status {
    justify-self: end;
  }
  .location {
    gap: 10px;
  }
  .caption {
    font:
      700 11px 'Courier New',
      monospace;
    text-transform: uppercase;
    letter-spacing: 0.065em;
    color: var(--muted);
  }
  .lane {
    scroll-margin-block: 50px 150px;
    width: 100%;
    min-height: clamp(44px, calc((100dvh - 263px) / 13), 67px);
    border-bottom: 1px solid var(--line);
    padding-block: 5px;
  }
  .lane:hover,
  .tracked {
    background: var(--track);
  }
  .lane.active {
    background: var(--highlight);
    box-shadow: inset 4px 0 var(--accent);
  }
  .locked,
  .locked .location {
    color: var(--muted);
    font-weight: 500;
  }
  .bar {
    height: 12px;
    flex: 1;
    background: var(--track);
    display: flex;
    overflow: hidden;
    border-radius: 2px;
  }
  .active .bar {
    background: color-mix(in srgb, var(--accent) 12%, var(--track));
  }
  .bar i {
    background: var(--tone);
    transition: width 0.18s ease-out;
  }
  .cell {
    min-width: 0;
  }
  .parts {
    display: block;
    text-align: right;
    font-size: 12px;
    color: var(--tone);
    margin-top: 3px;
  }
  .score b {
    min-width: 16px;
    text-align: right;
  }
  .projected {
    color: var(--accent);
  }
  .status {
    font-size: 12px;
    font-weight: bold;
    padding: 5px 8px;
    border-radius: 4px;
    text-align: right;
    overflow-wrap: anywhere;
    max-width: 100%;
  }
  .win {
    color: var(--positive);
    background: var(--positive-bg);
  }
  .loss {
    color: var(--negative);
    background: var(--negative-bg);
  }
  .expanded {
    margin-block: 8px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
    overflow: hidden;
  }
  .columns .short {
    display: none;
  }
  .status :global(svg) {
    margin-right: 3px;
  }
  @container (max-width: 770px) {
    .many .labels .long {
      display: none;
    }
    .many .labels .short {
      display: inline;
    }
  }
  @container (max-width: 820px) {
    .columns {
      gap: 7px;
      padding-inline: 8px;
      grid-template-columns: 160px repeat(var(--count), minmax(0, 1fr)) 88px;
      font-size: 13px;
    }
    .location {
      gap: 5px;
    }
    .location svg {
      display: none;
    }
    .status {
      padding: 5px;
    }
    .score {
      gap: 3px;
    }
  }
  @container (max-width: 680px) {
    .columns {
      grid-template-columns: 1.75fr repeat(var(--count), minmax(0, 1fr)) 1.38fr;
      gap: 4px;
      padding-inline: 5px;
      font-size: 12px;
    }
    .columns .long {
      display: none;
    }
    .columns .short {
      display: inline;
    }
    .caption {
      font-size: 10px;
      letter-spacing: 0;
    }
    .labels :is(button, span),
    .location,
    .score {
      gap: 2px;
    }
    .labels b {
      font-size: 13px;
    }
    .score b {
      min-width: 13px;
    }
    .bar {
      height: 10px;
    }
    .status {
      font-size: 11px;
      padding: 4px 2px;
    }
    .lane.active {
      box-shadow: inset 2px 0 var(--accent);
    }
  }
  @container (max-width: 475px) {
    .columns {
      grid-template-columns: 84px repeat(var(--count), minmax(0, 1fr)) 64px;
      gap: 3px;
      padding-inline: 3px;
    }
    .labels :is(button, span) {
      font-size: 10px;
    }
    .locked .status {
      padding-inline: 0;
      white-space: nowrap;
    }
    .locked .status :global(svg) {
      width: 11px;
      margin-right: 2px;
    }
    .parts {
      display: none;
    }
    .many .labels :is(button, span) {
      flex-direction: column;
      justify-content: center;
    }
    .many .score {
      flex-direction: column-reverse;
      align-items: stretch;
    }
    .many .score b {
      text-align: center;
    }
    .many .bar {
      flex: none;
      height: 5px;
    }
  }
  @container (max-width: 360px) {
    .location .caption {
      display: none;
    }
    .columns {
      grid-template-columns: 64px repeat(var(--count), minmax(0, 1fr)) 61px;
      gap: 2px;
    }
    .labels :is(button, span) {
      flex-direction: column;
      justify-content: center;
    }
  }
</style>
