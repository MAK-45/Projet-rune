<script lang="ts">
  import type { Snippet } from 'svelte';
  import Menu from '@lucide/svelte/icons/menu';
  import Book from '@lucide/svelte/icons/book-open';
  import History from '@lucide/svelte/icons/history';
  import Moon from '@lucide/svelte/icons/moon';
  import Sun from '@lucide/svelte/icons/sun';
  import User from '@lucide/svelte/icons/user-round';
  import Coins from '@lucide/svelte/icons/coins';
  import Crowd from '@lucide/svelte/icons/users-round';
  import Crown from '@lucide/svelte/icons/crown';
  import Altar from '@lucide/svelte/icons/landmark';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Expand from '@lucide/svelte/icons/maximize-2';
  import type { Screen } from '../controller';
  import type { Place } from '../../engine/types';
  import { colors } from '../setup';
  import { portrait } from '../library';
  import { deities } from '../deities';
  import { phase } from '../decisions';
  import {
    countAltars,
    tokens,
    playable,
    pieceLabel,
    type Tile,
  } from '../board';
  import GalleryTiles from './GalleryTiles.svelte';
  import PlayerRail from '../PlayerRail.svelte';

  let {
    screen,
    tiles,
    selected,
    choose,
    person,
    open,
    dock,
    pray,
    piece = $bindable(),
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    choose: (at: Place) => void;
    person: (i: number) => void;
    open: (
      name:
        | 'menu'
        | 'log'
        | 'all'
        | 'overview'
        | 'rules'
        | 'hand'
        | 'market'
        | 'place',
    ) => void;
    dock: Snippet;
    pray: () => void;
    piece?: string;
  } = $props();
  let v = $derived(screen.view);
  let actor = $derived(v.actor!);
  let self = $derived(v.players[actor]);
  let latest = $derived(
    screen.log
      .filter((e) => !e.forcedPass && e.lines.length)
      .slice(-3)
      .reverse(),
  );
  let placing = $derived(v.window === 'intention');
  let accessible = $derived(tiles.filter((t) => playable(v, t.at)).length);
</script>

<main>
  <header>
    <div class="bar line between">
      <button
        class="logo"
        aria-label="Menu de la partie"
        onclick={() => open('menu')}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
        >
          <path
            d="M24 3 45 39H3Z M24 45 6 13H42Z M7 24Q24 6 41 24Q24 42 7 24Z"
          />
          <circle cx="24" cy="24" r="7" /><circle
            cx="24"
            cy="24"
            r="3"
            fill="currentColor"
          />
        </svg>CULTE
      </button>
      <div class="phases line" aria-live="polite">
        <b class="eyebrow">Tour {v.turn}</b>
        <span class={{ current: !v.contest }}
          ><Sun size={19} />{placing || v.contest
            ? 'Intention'
            : phase(v)}</span
        ><i></i>
        <span class={{ current: !!v.contest }}
          ><Moon size={18} />Résolution</span
        >
      </div>
      <div class="tools line">
        <button aria-label="Règles du jeu" onclick={() => open('rules')}
          ><Book size={19} /><span>Règles</span></button
        >
        <button aria-label="Journal public" onclick={() => open('log')}
          ><History size={20} /></button
        >
        <button aria-label="Menu" onclick={() => open('menu')}
          ><Menu size={21} /></button
        >
      </div>
    </div>
  </header>
  <div class="mobile">
    <PlayerRail {screen} player={person} all={() => open('all')} />
  </div>
  <div class="middle scroll">
    <div class="bar table">
      <section>
        <div class="heading line between">
          <h1>
            <button onclick={() => open('overview')}
              >La Cité Éternelle <Expand size={16} /></button
            >
          </h1>
          {#if placing}<span class="line muted"
              ><User size={16} />{self.followers} Fidèles · {accessible}/13
              lieux accessibles</span
            >{/if}
          <button class="gold market" onclick={() => open('market')}
            >Palais</button
          >
        </div>
        <GalleryTiles {screen} {tiles} {selected} {choose} />
      </section>
      <aside class="ledger">
        <div class="heading line between">
          <h2>Les cultes</h2>
          <button class="gold" onclick={() => open('all')}
            >Tous les joueurs</button
          >
        </div>
        {#each v.players as p, i (p.color)}
          {@const color = colors[p.color]}
          <button
            class={['cult', { self: i === actor }]}
            style:--tone={color.tone}
            onclick={() => person(i)}
          >
            <span class="line">
              <img class="avatar" src={portrait(p.rune, screen.theme)} alt="" />
              <span class="fill">
                <span class="name">{color.symbol} {screen.names[i]}</span>
                <small
                  >{deities[p.rune]} · {p.invocations
                    ? 'Ténèbres'
                    : 'Lumière'}{v.first === i ? ' · PJ' : ''}</small
                >
              </span>
              <span class="gold"
                >{#if v.supremacy?.owner === i}<Crown size={16} />{/if}
                {p.power} PD</span
              >
            </span>
            <span class="line stats between">
              <span title="Fidèles"><User />{p.followers}</span>
              <span title="Pièces"><Coins />{p.coins}</span>
              <span title="Autels"><Altar />{countAltars(v, i)}</span>
              <span title="Foules"><Crowd />{p.crowds}</span>
              <span title="Cartes"><Cards />{p.miracles + p.intrigues}</span>
            </span>
          </button>
        {/each}
        <div class="journal">
          <div class="line between">
            <h2>Journal</h2>
            <button class="gold" onclick={() => open('log')}>Tout voir</button>
          </div>
          {#each latest as entry (entry.revision)}
            {@const line = entry.lines[0]}
            {@const name =
              entry.actor !== undefined ? screen.names[entry.actor] : undefined}
            <p>
              {#if entry.actor !== undefined && name && line.startsWith(name + ' ')}<b
                  style:color={colors[v.players[entry.actor].color].tone}
                  >{name}</b
                >{line.slice(name.length)}{:else}{line}{/if}
            </p>
          {:else}<p>{screen.names[v.first]} commence le tour.</p>{/each}
        </div>
        <button class="gold full" onclick={() => open('market')}
          >Marché du Palais</button
        >
      </aside>
    </div>
  </div>
  <footer class="scroll">
    <div class="bar">
      {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
      {#if placing}
        <div class="placement">
          <button class="intro" onclick={() => person(actor)}>
            <span class="own">
              <b class="ellipsis" style:color={colors[self.color].tone}
                >{colors[self.color].symbol} {screen.names[actor]}</b
              >
              <span title="Fidèles"><User size={16} /> {self.followers}</span>
              <span title="Pièces"><Coins size={16} /> {self.coins}</span>
              <span title="Foules"><Crowd size={16} /> {self.crowds}</span>
            </span>
            <strong>{piece ? 'Choisissez un lieu' : 'À vous de jouer'}</strong>
            <small
              >{screen.names[actor]} · {piece
                ? pieceLabel(v, piece)
                : 'Choisissez un Prêtre ou un lieu.'}</small
            >
          </button>
          <div class="line pieces scroll">
            {#each tokens(v, actor) as [value, ids] (value)}
              {@const id = ids[0]}
              <button
                class="token"
                aria-label={pieceLabel(v, id)}
                aria-pressed={piece === id}
                onclick={() => (piece = piece === id ? undefined : id)}
              >
                {#if value === 'P'}<Crown
                    size={19}
                  />{self.patriarch}{:else}{value}{/if}
                {#if ids.length > 1}<small>×{ids.length}</small>{/if}
              </button>
            {/each}
          </div>
          <div class="line actions">
            <button
              class="hand"
              aria-label={'Ma main · ' + v.hand.length}
              onclick={() => open('hand')}
              ><Cards size={18} /><span>Ma main</span>{v.hand.length}</button
            >
            <button class="primary" onclick={pray}
              ><Moon size={18} />Prier</button
            >
          </div>
        </div>
      {:else}
        {#if selected}<button class="gold" onclick={() => open('place')}
            >Fiche du lieu {selected}</button
          >{/if}
        {@render dock()}
      {/if}
    </div>
  </footer>
</main>

<style>
  main {
    height: 100dvh;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  header,
  footer {
    background: #101116eb;
    border-bottom: 1px solid var(--line);
    padding-top: env(safe-area-inset-top);
  }
  .bar {
    width: 94%;
    max-width: 1600px;
    margin: auto;
  }
  header .bar {
    min-height: 70px;
  }
  .logo {
    letter-spacing: 0.2em;
    color: var(--gold);
    font: 1.75rem var(--title);
  }
  .logo svg {
    width: 45px;
    height: 45px;
    stroke-width: 0.8;
  }
  .phases {
    font-size: 0.9rem;
    gap: 18px;
  }
  .phases span {
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--muted);
  }
  .phases .current {
    color: #fff3d4;
  }
  .phases i {
    width: 50px;
    height: 1px;
    background: #474444;
  }
  .tools button {
    border: 1px solid #44444c;
    border-radius: 8px;
    color: #ddd9d2;
  }
  .tools button:first-child {
    padding: 0 14px;
  }
  .table {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(276px, 23vw, 355px);
    gap: 2vw;
    padding: 16px 0 20px;
  }
  .heading {
    margin-bottom: 10px;
    font-size: 0.86rem;
  }
  h1 {
    font-size: clamp(1.35rem, 2vw, 2rem);
  }
  h2 {
    font-size: 1.36rem;
  }
  .heading :global(svg),
  .intro strong {
    color: var(--gold);
  }
  .ledger {
    background: none;
  }
  .cult,
  .journal {
    display: block;
    text-align: left;
    width: 100%;
    margin-bottom: 10px;
    border: 1px solid var(--line);
    border-radius: 11px;
    background: var(--surface);
    padding: 13px;
    font-size: 0.88rem;
  }
  .self {
    border-color: #987845;
    background: linear-gradient(110deg, #352a20, #1d1c20);
  }
  .name {
    display: block;
    font: 1.22rem var(--title);
    color: var(--tone);
    overflow-wrap: anywhere;
  }
  .stats {
    margin-top: 11px;
    border-top: 1px solid #ffffff15;
    padding-top: 10px;
  }
  .stats :global(svg) {
    width: 16px;
    height: 16px;
    margin-right: 5px;
    color: var(--muted);
  }
  .stats span:nth-child(2) :global(svg) {
    color: var(--gold);
  }
  .journal {
    padding: 4px 15px 14px;
    margin-top: 16px;
  }
  .journal p {
    color: var(--muted);
    margin: 7px 0;
    overflow-wrap: anywhere;
  }
  .mobile,
  .market {
    display: none;
  }
  footer {
    background: #17181ffb;
    border-top: 1px solid #564832;
    box-shadow: 0 -10px 35px #09091188;
    padding: 9px 0 max(9px, env(safe-area-inset-bottom));
    max-height: 40dvh;
  }
  .placement {
    display: grid;
    grid-template-columns: 1fr minmax(0, auto) 1fr;
    align-items: center;
    gap: 14px;
  }
  .intro {
    align-items: start;
    flex-direction: column;
    gap: 4px;
    text-align: left;
    overflow-wrap: anywhere;
  }
  .intro strong {
    font: 1.37rem var(--title);
  }
  .pieces {
    padding: 12px 6px 6px;
    gap: 12px;
  }
  .token {
    flex: none;
    position: relative;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    color: #fff9e7;
    background: radial-gradient(
      circle at 42% 15%,
      #ddaf51,
      #885e1e 58%,
      #382408
    );
    text-shadow: 0 1px 2px #402100;
    box-shadow:
      0 2px 5px #0007,
      inset 0 0 0 3px #5034168c;
    border: 1px solid #f4d492;
    font: bold 1.38rem var(--title);
  }
  .token :global(svg) {
    position: absolute;
    top: -11px;
    color: #ffe1a0;
    fill: #74532c;
  }
  .token small {
    position: absolute;
    bottom: -3px;
    right: -4px;
    background: var(--base);
    border-radius: 6px;
    color: white;
    font: 0.78rem var(--body);
  }
  .token[aria-pressed='true'],
  .token:hover {
    outline: 2px solid #f6d697;
    outline-offset: 3px;
    box-shadow: 0 0 18px #fdba4d55;
  }
  .own {
    display: none;
  }
  .actions {
    justify-self: end;
  }
  .primary {
    min-width: 116px;
  }
  @media (max-width: 1139px) {
    main {
      grid-template-rows: auto auto minmax(0, 1fr) auto;
    }
    .mobile,
    .market {
      display: block;
    }
    .ledger,
    .heading .muted {
      display: none;
    }
    .table {
      grid-template-columns: minmax(0, 1fr);
      padding-top: 4px;
    }
    .heading {
      margin-bottom: 4px;
    }
    .token {
      width: 48px;
      height: 48px;
    }
    .pieces {
      gap: 8px;
    }
    .own {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      font-size: 0.92rem;
    }
    .own span {
      white-space: nowrap;
    }
    .own :global(svg) {
      color: var(--gold);
    }
    .intro strong {
      display: none;
      font-size: 1.14rem;
    }
    .intro small {
      font-size: 0.8rem;
    }
    .primary {
      min-width: 80px;
    }
    .hand span {
      display: none;
    }
  }
  @media (max-width: 850px) {
    header .bar {
      min-height: 56px;
    }
    .tools button:first-child,
    .phases span:not(.current),
    .phases i {
      display: none;
    }
    .phases {
      gap: 8px;
    }
    .logo {
      font-size: 1.19rem;
      gap: 4px;
      letter-spacing: 0.12em;
    }
    .logo svg {
      width: 30px;
    }
    .placement {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0 8px;
    }
    .intro {
      grid-column: 1;
      min-width: 0;
      flex-direction: column;
      align-items: center;
      justify-content: start;
      min-height: 48px;
      gap: 2px;
      justify-content: center;
      align-items: start;
      min-width: 0;
    }
    .intro small {
      display: none;
    }
    .own b {
      flex: 1;
    }
    .actions {
      display: contents;
    }
    .actions .hand {
      grid-row: 1;
      grid-column: 2;
    }
    .pieces {
      grid-row: 2;
      grid-column: 1;
      min-width: 0;
    }
    .actions .primary {
      grid-row: 2;
      grid-column: 2;
    }
    .own {
      gap: 12px;
    }
    .pieces {
      padding-top: 10px;
    }
    .actions {
      gap: 6px;
    }
    .actions :global(svg) {
      display: none;
    }
    .actions .hand {
      padding: 0 6px;
      gap: 3px;
    }
    .actions .hand :global(svg) {
      display: block;
    }
    .actions .primary {
      padding: 0 10px;
      min-width: 60px;
    }
    footer {
      padding-top: 5px;
    }
  }
  @media (max-width: 500px) {
    .phases .current :global(svg),
    .tools button:first-child,
    .logo svg {
      display: none;
    }
    .phases {
      font-size: 0.79rem;
      gap: 6px;
    }
    .phases b {
      letter-spacing: 0;
      font-size: 0.74rem;
    }
    .tools {
      gap: 4px;
    }
    .tools button {
      border: 0;
    }
    .pieces {
      padding-inline: 4px;
      gap: 6px;
    }
  }
  @media (max-width: 350px) {
    .own {
      gap: 6px;
      font-size: 0.84rem;
    }
    .pieces {
      gap: 5px;
    }
    .placement {
      column-gap: 5px;
    }
    .actions .primary {
      padding-inline: 6px;
    }
  }
  @media (max-height: 500px) {
    .mobile {
      display: none;
    }
    main {
      grid-template-rows: auto minmax(0, 1fr) auto;
    }
    .table {
      grid-template-columns: minmax(0, 1fr);
    }
    footer {
      max-height: 36dvh;
    }
  }
</style>
