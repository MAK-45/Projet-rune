<script lang="ts">
  import type { Snippet } from 'svelte';
  import Book from '@lucide/svelte/icons/book-open-text';
  import Compass from '@lucide/svelte/icons/compass';
  import Expand from '@lucide/svelte/icons/maximize-2';
  import Menu from '@lucide/svelte/icons/menu';
  import Scroll from '@lucide/svelte/icons/scroll-text';
  import Users from '@lucide/svelte/icons/users';
  import Chevron from '@lucide/svelte/icons/chevron-right';
  import type { Screen } from '../controller';
  import type { Place } from '../../engine/types';
  import { colors } from '../setup';
  import { where } from '../library';
  import { phase } from '../decisions';
  import { effects } from '../descriptions';
  import { priority, type Tile } from '../board';
  import Atlas from './Atlas.svelte';
  import List from './List.svelte';

  let {
    screen,
    tiles,
    selected,
    piece,
    choose,
    ledger = $bindable(),
    track = $bindable(),
    open,
    person,
    dock,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    piece?: string;
    choose: (place: Place) => void;
    ledger?: boolean;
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
    <div class="fill"><b>RUNE</b> <span>Registre de la cité</span></div>
    <div class="when">
      <strong>Tour {v.turn}</strong><span>{phase(v)}</span>
    </div>
    <button aria-label="Journal public" onclick={() => open('log')}
      ><Scroll size={22} /></button
    >
  </div>
  <div class="firms" role="group" aria-label="Repérer un joueur sur le plan">
    {#each v.players as p, i (p.color)}
      {@const color = colors[p.color]}
      <button
        style:--tone={color.tone}
        class:acting={i === v.actor}
        aria-label={'Repérer ' +
          screen.names[i] +
          (i === v.first ? ' · Premier joueur' : '')}
        aria-pressed={i === track}
        onclick={() => {
          track = track === i ? undefined : i;
          ledger = false;
        }}
      >
        <b>{color.symbol}</b><span class="ellipsis">{screen.names[i]}</span>
        <small>{p.power} PD{i === v.first ? ' · PJ' : ''}</small>
      </button>
    {/each}
    <button
      class="compare"
      onclick={() => open('all')}
      aria-label="Comparer tous les joueurs"><Users size={19} />Tous</button
    >
  </div>
  <div class="spread" class:reading={ledger}>
    <section class="plan" aria-label="Plan de la cité">
      <Atlas {screen} {tiles} {selected} {piece} {choose} {track} />
    </section>
    <section class="entries scroll" aria-label="Registre des lieux">
      <h2 class="divider">Registre des lieux</h2>
      {#key ledger}<List {screen} {tiles} {selected} {piece} {choose} />{/key}
    </section>
  </div>
  <div class="ribbon">
    <div class="tabs">
      <button aria-pressed={!ledger} onclick={() => (ledger = false)}
        ><Compass size={18} />Plan</button
      >
      <button aria-pressed={!!ledger} onclick={() => (ledger = true)}
        ><Book size={18} />Registre</button
      >
    </div>
    <button
      class="enlarge"
      aria-label="Agrandir le plateau"
      onclick={() => open('overview')}
      ><Expand size={17} /><span>Vue d’ensemble</span></button
    >
  </div>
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
    min-height: 580px;
    max-width: 680px;
    margin: auto;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr) auto auto;
    background: var(--paper);
    box-shadow: 0 0 42px #37230b40;
  }
  .mast,
  .ribbon {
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
  .mast button,
  .enlarge {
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
  .mast button:focus-visible,
  .ribbon button:focus-visible {
    outline-color: var(--brass);
  }
  .firms {
    display: flex;
    gap: 2px;
    align-items: stretch;
    padding: 0 3px;
    border-block: 1px solid var(--border);
    background: var(--paper);
  }
  .firms button:not(.compare) {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, auto);
    align-content: center;
    flex: 1;
    gap: 0 5px;
    color: var(--tone);
    font-weight: bold;
    font-size: 0.9rem;
    min-width: 0;
  }
  .firms b {
    grid-row: span 2;
    display: grid;
    place-items: center;
    background: var(--tone);
    color: var(--ink);
    border: 3px double var(--base);
    border-radius: 50%;
    width: 29px;
    height: 29px;
  }
  .firms small {
    font-size: 0.77rem;
  }
  .firms button.acting:after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 8%;
    right: 8%;
    height: 3px;
    background: var(--tone);
  }
  .firms button[aria-pressed='true']:not(.compare) {
    background: var(--tone);
    color: var(--ink);
  }
  .firms [aria-pressed='true'] small {
    color: inherit;
  }
  .compare {
    font-size: 0.78rem;
    gap: 2px;
    flex-direction: column;
    color: var(--accent);
    border-left: 1px solid var(--line);
  }
  .spread {
    min-height: 0;
    overflow: auto;
    position: relative;
  }
  .plan {
    height: 100%;
    min-height: 380px;
  }
  .entries {
    height: 100%;
    padding: 0 12px 12px;
  }
  .entries h2 {
    padding-top: 14px;
    color: var(--accent);
  }
  .ribbon {
    border-block: 3px double var(--brass);
    justify-content: space-between;
  }
  .tabs {
    display: flex;
    gap: 2px;
  }
  .tabs button,
  .enlarge {
    padding: 0 10px;
    font-weight: bold;
  }
  .tabs [aria-pressed='true'] {
    color: var(--brass);
    box-shadow: inset 0 -3px var(--brass);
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
    .firms:has(button:nth-child(5)) button:not(.compare) {
      display: flex;
      flex-direction: column;
      gap: 1px;
      font-size: 0.82rem;
    }
    .firms:has(button:nth-child(5)) b {
      width: 24px;
      height: 24px;
    }
    .firms:has(button:nth-child(5)) span {
      max-width: 100%;
    }
    .firms:has(button:nth-child(5)) small {
      display: none;
    }
    .enlarge {
      font-size: 0.84rem;
      padding: 0 5px;
    }
  }
  @media (max-width: 368px) {
    .enlarge span {
      display: none;
    }
  }
  @media (max-width: 899px) {
    .reading .plan,
    .spread:not(.reading) .entries {
      display: none;
    }
  }
  @media (min-width: 900px) {
    .folio {
      max-width: min(1380px, max(980px, 144dvh));
      grid-template-columns: minmax(0, 1.58fr) minmax(350px, 1fr);
      grid-template-rows: auto auto minmax(0, 1fr) auto;
      column-gap: 0;
    }
    .mast {
      grid-column: 1/-1;
      padding-inline: 16px;
      min-height: 58px;
    }
    .mast b {
      font-size: 1.75rem;
    }
    .firms {
      grid-column: 1;
      grid-row: 2;
      min-height: 58px;
    }
    .spread {
      display: contents;
    }
    .plan {
      grid-column: 1;
      grid-row: 3/5;
      min-height: 0;
      overflow: auto;
    }
    .entries {
      grid-column: 2;
      grid-row: 2/4;
      border-left: 5px double var(--border);
      padding-inline: 20px;
      box-shadow: inset 12px 0 18px -16px #674d22;
    }
    .desk {
      grid-column: 2;
      grid-row: 4;
      max-height: 52dvh;
      padding: 8px 18px 14px;
      border: 3px double var(--border);
    }
    .ribbon {
      grid-column: 1;
      grid-row: 3/5;
      align-self: start;
      justify-self: center;
      z-index: 2;
      border-radius: 0 0 10px 10px;
      border-top: 0;
    }
    .tabs {
      display: none;
    }
    .enlarge {
      font-size: 0.9rem;
      min-height: 48px;
    }
  }
</style>
