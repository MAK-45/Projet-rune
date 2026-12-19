<script lang="ts">
  import type { Snippet } from 'svelte';
  import Menu from '@lucide/svelte/icons/menu';
  import Scroll from '@lucide/svelte/icons/scroll-text';
  import PlayerRail from '../PlayerRail.svelte';
  import Chevron from '@lucide/svelte/icons/chevron-right';
  import type { Screen } from '../controller';
  import type { Place } from '../../engine/types';
  import { colors } from '../setup';
  import { where } from '../library';
  import { phase } from '../decisions';
  import { effects } from '../descriptions';
  import { priority, type Tile } from '../board';
  import List from './List.svelte';

  let {
    screen,
    tiles,
    selected,

    choose,
    track = $bindable(),
    open,
    person,
    dock,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;

    choose: (place: Place) => void;
    track?: number;
    open: (name: 'menu' | 'log' | 'all' | 'overview' | 'place') => void;
    person: (i: number) => void;
    dock: Snippet;
  } = $props();
  let v = $derived(screen.view);
  let result = $derived(v.contest?.result);
  let found = $derived(
    tiles.filter((t) => t.people.some((p) => p.seat === track)).length,
  );
</script>

<main class="folio">
  <div class="mast">
    <button aria-label="Menu" onclick={() => open('menu')}
      ><Menu size={21} /></button
    >
    <div class="fill"><b>CULTE</b> <span>Registre de la cité</span></div>
    <div class="when">
      <strong>Tour {v.turn}</strong><span>{phase(v)}</span>
    </div>
    <button aria-label="Journal public" onclick={() => open('log')}
      ><Scroll size={22} /></button
    >
  </div>
  <PlayerRail
    {screen}
    {track}
    player={(i) => (track = track === i ? undefined : i)}
    all={() => open('all')}
  />
  <section class="entries scroll" aria-label="Registre des lieux">
    <h2 class="divider">Registre des lieux</h2>
    <List {screen} {tiles} {selected} {choose} {track} />
  </section>
  <div class="desk scroll">
    {#if track !== undefined}
      {@const index = track}
      <button
        class="report"
        onclick={() => person(index)}
        style:color={colors[v.players[index].color].tone}
      >
        <b class="ellipsis">{screen.names[index]}</b> · {found} lieu{found === 1
          ? ''
          : 'x'} · Fiche <Chevron size={15} />
      </button>
    {/if}
    {#if selected}
      <button class="report full" onclick={() => open('place')}>
        <b>{selected} · {where(selected)}</b>
        <span class="fill">{effects['L' + selected]}</span><Chevron size={16} />
      </button>
    {/if}
    {#if v.contest}<details>
        <summary
          >{v.contest.at} · {where(v.contest.at)} · {result
            ? result.winner === null
              ? 'Aucun vainqueur'
              : screen.names[result.winner] + ' en tête'
            : 'Départage'}</summary
        >
        <p>{priority(v, screen.names)}</p>
        {#if result}{#each result.eligible as i (i)}<p>
              {screen.names[i]} · {result.influence[i]} d’influence · {v
                .players[i].power} PD
            </p>{/each}{/if}
      </details>{/if}
    {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
    {@render dock()}
  </div>
</main>

<style>
  .folio {
    --sea: #103d3b;
    --brass: #e8c788;
    display: grid;
    height: 100dvh;

    max-width: 680px;
    margin: auto;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    background: var(--paper);
    box-shadow: 0 0 42px #37230b40;
  }
  .mast {
    display: flex;
    align-items: center;
    color: #fff4d8;
    background: var(--sea);
    padding: 0 4px;
    box-shadow: inset 0 0 0 1px #e6ba764d;
  }
  .mast {
    padding-top: env(safe-area-inset-top);
    border-bottom: 3px double var(--brass);
  }
  .mast b {
    font: 700 1.28rem var(--title);
    color: var(--brass);
    letter-spacing: 0.11em;
  }
  .mast .fill span {
    font: 700 0.94rem var(--title);
    margin-left: 10px;
  }
  .mast button {
    color: var(--brass);
  }
  .when {
    display: grid;
    text-align: right;
    font-size: 0.81rem;
    line-height: 1.04;
  }
  .when span {
    color: var(--brass);
  }
  .mast button:focus-visible {
    outline-color: var(--brass);
  }
  .entries {
    height: 100%;
    padding: 0 12px 12px;
  }
  .entries h2 {
    padding-top: 14px;
    color: var(--accent);
  }
  .desk {
    border-top: 1px solid var(--border);
    padding: 4px 12px max(8px, env(safe-area-inset-bottom));
    max-height: 40dvh;
  }
  .report {
    color: var(--target);
    text-align: left;
    border-bottom: 1px solid var(--line);
    font-size: 0.9rem;
    line-height: 1.12;
  }
  .report b {
    font-family: var(--title);
    max-width: 45%;
  }
  .report span {
    color: var(--muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  @media (max-width: 540px) {
    .mast .fill span {
      display: none;
    }
  }
  @media (min-width: 900px) {
    .folio {
      max-width: 1000px;
    }
  }
</style>
