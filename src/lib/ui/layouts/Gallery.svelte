<script lang="ts">
  import Reserve from '../Reserve.svelte';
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
  import { countAltars, playable, type Tile } from '../board';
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
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    choose: (at: Place) => void;
    person: (i: number) => void;
    open: (
      name: 'menu' | 'log' | 'all' | 'overview' | 'rules' | 'market' | 'place',
    ) => void;
    dock: Snippet;
    pray: () => void;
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
  <header class:placing>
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
      {#if placing}<button class="pray" onclick={pray}
          ><span class="eyebrow">Prier</span></button
        >{/if}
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
    {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  </header>
  <div class="mobile">
    <PlayerRail
      {screen}
      includeActor={placing}
      player={person}
      all={() => open('all')}
    />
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
            <Reserve {screen} seat={i} size={32} /></button
          >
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
  {#if !placing}
    <footer class="scroll">
      <div class="bar">
        {#if selected}<button class="gold" onclick={() => open('place')}
            >Fiche du lieu {selected}</button
          >{/if}
        {@render dock()}
      </div>
    </footer>
  {/if}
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
  .heading :global(svg) {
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
  .pray {
    min-width: 60px;
    min-height: 44px;
  }
  .pray span {
    padding: 7px 10px;
    border-radius: 6px;
    background: linear-gradient(#f3d795, #d3a75d);
    color: var(--ink);
  }
  .middle {
    padding-bottom: env(safe-area-inset-bottom);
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
    header.placing .bar,
    .placing button {
      min-height: 44px;
    }
    .placing .phases span {
      display: none;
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
    .phases b,
    .pray span {
      letter-spacing: 0;
      font-size: 0.74rem;
    }
    .tools {
      gap: 4px;
    }
    .tools button {
      border: 0;
    }
    .placing .bar {
      gap: 4px;
    }
    .placing .phases b {
      white-space: nowrap;
    }
  }
  @media (max-width: 385px) {
    .placing .logo {
      display: none;
    }
  }
  @media (max-height: 500px) {
    .mobile {
      max-height: 28dvh;
      overflow-y: auto;
    }
    footer {
      max-height: 36dvh;
    }
  }
</style>
