<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Book from '@lucide/svelte/icons/book-open';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import History from '@lucide/svelte/icons/history';
  import Menu from '@lucide/svelte/icons/menu';
  import X from '@lucide/svelte/icons/x';
  import Info from '@lucide/svelte/icons/info';
  import type { Screen } from '../controller';
  import type { Action } from '../../engine';
  import type { Place } from '../../engine/types';
  import type { Tile } from '../board';
  import { effects } from '../descriptions';
  import { phase } from '../decisions';
  import { placeArt, where } from '../library';
  import { colors } from '../setup';
  import { standings, numberLabel } from './balance';
  import BalanceTiles from './BalanceTiles.svelte';
  import BalancePlayers from './BalancePlayers.svelte';
  import PriestChoice from '../PriestChoice.svelte';
  import Forces from '../Forces.svelte';

  let {
    screen,
    tiles,
    selected,
    choose,
    inspect,
    close,
    person,
    open,
    dock,
    ask,
    submit,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    choose: (at: Place) => void;
    inspect: (at: Place) => void;
    close: () => void;
    person: (seat: number) => void;
    open: (name: 'menu' | 'log' | 'overview' | 'rules' | 'hand') => void;
    dock: Snippet;
    ask: (action: Action) => void;
    submit: (action: Action) => void;
  } = $props();

  let v = $derived(screen.view);
  let actor = $derived(v.actor!);
  let placing = $derived(v.window === 'intention');
  let prayer = $derived(v.options.find((a) => a.decision.kind === 'pray'));
  let filter = $state(0);
  const tabs = ['Tous', 'Accessibles', 'En tête'];
  let current = $derived(placing ? standings(v, tiles) : undefined);
  // Un lieu choisi dans la vue d'ensemble peut être masqué par le filtre.
  let active = $derived(
    selected && !current?.groups[filter].some((t) => t.at === selected)
      ? 0
      : filter,
  );
  let rows = $derived(current?.groups[active] ?? tiles);

  function locate(node: HTMLElement) {
    void tick().then(() => {
      if (node.isConnected) node.scrollIntoView({ block: 'nearest' });
    });
  }
</script>

<main>
  <header>
    <div class="wrapline line">
      <button
        class="brand"
        aria-label="Menu de la partie"
        onclick={() => open('menu')}
      >
        <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
          <path
            d="M1 35 20 2l19 33H29L20 19 11 35ZM15 35l5-9 5 9Z"
            fill="var(--on-dark)"
          />
        </svg>CULTE
      </button>
      <div class="phase fill" aria-live="polite">
        <b>Tour {v.turn}</b> <strong>{placing ? 'Intention' : phase(v)}</strong>
      </div>
      {#if prayer}
        <button class="pray" onclick={() => prayer && ask(prayer)}>Prier</button
        >
      {/if}
      <button aria-label="Règles du jeu" onclick={() => open('rules')}
        ><Book size={19} /><span>Guide</span></button
      >
      <button aria-label="Journal public" onclick={() => open('log')}
        ><History size={19} /><span>Journal</span></button
      >
      <button aria-label="Menu" onclick={() => open('menu')}
        ><Menu size={21} /></button
      >
    </div>
  </header>
  {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  <section class="wrapline">
    {#if placing}
      <BalancePlayers {screen} {person} />
    {:else}
      <div class="commands">{@render dock()}</div>
    {/if}
    <div class="line between head">
      <h1>Rapport de force</h1>
      {#if placing}
        <button class="aqua" onclick={() => open('hand')}
          ><Cards size={17} />Ma main ({v.hand.length})</button
        >
      {/if}
    </div>
    {#if current}
      <div class="tabs line" role="group" aria-label="Filtrer les lieux">
        {#each tabs as tab, i (tab)}
          <button
            aria-pressed={active === i}
            disabled={!current.groups[i].length}
            onclick={() => {
              filter = i;
              if (
                selected &&
                !current?.groups[i].some((t) => t.at === selected)
              )
                close();
            }}
          >
            {tab} · {current.groups[i].length}
          </button>
        {/each}
      </div>
    {/if}
    <BalanceTiles
      {screen}
      {person}
      tiles={rows}
      {selected}
      {current}
      expandedAt={placing ? selected : undefined}
      choose={(at) => (placing && at === selected ? close() : choose(at))}
    >
      {#snippet expanded(tile)}
        <div
          class="location-card"
          style:--tone={colors[v.players[actor].color].tone}
          {@attach locate}
        >
          <div
            class="hero"
            style:--picture={'url(' + placeArt(tile.at, screen.theme) + ')'}
          >
            <div class="line">
              <button
                class="details fill"
                onclick={() => inspect(tile.at)}
                aria-label={'Détails du lieu · ' + where(tile.at)}
              >
                <span>{numberLabel(tile.at)}</span>
                <h2>{where(tile.at)}</h2>
                <Info size={16} />
              </button>
              <button class="close" aria-label="Fermer la tuile" onclick={close}
                ><X size={20} /></button
              >
            </div>
            <p>{effects['L' + tile.at]}</p>
          </div>
          {#each tile.people as p (p.seat)}
            <div class="presence line" style:color={p.tone}>
              <b class="fill ellipsis">{p.symbol} {p.name}</b>
              <Forces {p} discs /><b>= {p.influence}</b>
            </div>
          {/each}
          <PriestChoice {screen} {tile} {submit} {close}>
            {#snippet identity()}
              <b class="fill ellipsis" style:color="var(--tone)"
                >{screen.names[actor]}</b
              >
            {/snippet}
          </PriestChoice>
        </div>
      {/snippet}
    </BalanceTiles>
    <button class="aqua full" onclick={() => open('overview')}
      >Vue d’ensemble <ArrowUpRight size={16} /></button
    >
  </section>
</main>

<style>
  main {
    --bar-height: 60px;
    --header-offset: calc(var(--bar-height) + env(safe-area-inset-top));
    font-size: 14px;
  }
  header {
    position: sticky;
    top: 0;
    z-index: 2;
    background: #151c1c;
    color: white;
    padding-top: env(safe-area-inset-top);
  }
  .wrapline {
    width: min(94%, 1280px);
    margin: auto;
  }
  header .line {
    min-height: var(--bar-height);
    gap: 20px;
  }
  .brand {
    font: bold italic 27px Arial;
    letter-spacing: -1.6px;
  }
  .phase {
    font-weight: bold;
  }
  .phase strong {
    color: var(--on-dark);
    margin-left: 10px;
  }
  header button:hover {
    color: var(--on-dark);
  }
  .pray {
    font-weight: bold;
    color: var(--on-dark);
    border: 1px solid currentColor;
    border-radius: 7px;
    min-height: 38px;
    padding-inline: 16px;
  }
  .commands {
    max-width: 740px;
    margin: 14px auto;
  }
  .head {
    margin-block: 6px;
  }
  h1 {
    font-size: clamp(23px, 3vw, 34px);
  }
  .aqua {
    font-weight: bold;
    font-size: 14px;
    min-height: 44px;
  }
  .tabs {
    gap: 3px;
    background: var(--track);
    border-radius: 8px;
    padding: 4px;
    width: fit-content;
    margin-bottom: 12px;
  }
  .tabs button {
    padding: 6px 20px;
    min-height: 36px;
    border-radius: 5px;
    font-weight: bold;
    font-size: 14px;
    color: var(--muted);
  }
  .tabs button[aria-pressed='true'] {
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 1px 3px #1517191f;
  }
  .location-card {
    scroll-margin: calc(var(--header-offset) + 100px) 0 14px;
  }
  .hero {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: end;
    min-height: 145px;
    padding: 10px 18px 16px;
  }
  .details {
    justify-content: start;
    text-align: left;
    text-shadow: 0 1px 4px #000;
  }
  .details span {
    font-size: 16px;
    color: var(--on-dark);
  }
  h2 {
    font-size: 26px;
  }
  .close {
    position: absolute;
    right: 5px;
    top: 5px;
    background: #101715b8;
    border-radius: 50%;
    min-width: 40px;
    min-height: 40px;
  }
  .hero p {
    line-height: 1.35;
    text-shadow: 0 1px 3px #000;
    max-width: 65ch;
  }
  .presence {
    min-height: 40px;
    padding: 5px 12px;
    border-bottom: 1px solid var(--line);
    --disc: 28px;
  }
  .presence :global(.forces) {
    max-width: 60%;
  }
  @media (min-width: 800px) {
    .location-card {
      display: grid;
      grid-template-columns: 39% minmax(0, 1fr);
      grid-template-rows: auto 1fr;
    }
    .hero {
      grid-area: 1/1/3;
    }
    .presence {
      grid-column: 1;
    }
    .location-card :global(.player) {
      grid-area: 1/2;
    }
    .location-card :global(.choice) {
      grid-column: 2;
      grid-row: 2 / span 6;
    }
  }
  @media (max-width: 700px) {
    main {
      --bar-height: 54px;
    }
    header .line {
      gap: 4px;
    }
    header button {
      min-width: 36px;
      min-height: 44px;
    }
    header button span {
      display: none;
    }
    .brand {
      font-size: 21px;
      gap: 3px;
    }
    .brand svg {
      width: 23px;
    }
    .phase {
      font-size: 12px;
      margin-left: 4px;
    }
    .phase strong {
      margin-left: 3px;
    }
    .pray {
      padding-inline: 9px;
      font-size: 13px;
    }
    .head {
      margin: 0 0 4px;
    }
    .tabs {
      width: 100%;
      margin-bottom: 10px;
    }
    .tabs button {
      flex: 1;
      padding-inline: 0;
      font-size: 12px;
    }
    .aqua {
      font-size: 12px;
      gap: 4px;
    }
    .hero {
      min-height: 112px;
      padding: 20px 12px 12px;
    }
    .hero p {
      font-size: 13px;
    }
    .details {
      padding-right: 28px;
    }
    h2 {
      font-size: 21px;
    }
  }
  @media (max-width: 385px) {
    .phase strong {
      display: block;
      margin-left: 0;
    }
    .brand {
      font-size: 19px;
    }
    h1 {
      font-size: 21px;
    }
    .aqua :global(svg) {
      display: none;
    }
    .tabs button {
      font-size: 11px;
    }
  }
  @media (max-width: 345px) {
    .brand svg {
      display: none;
    }
    .phase {
      margin-left: 0;
    }
  }
</style>
