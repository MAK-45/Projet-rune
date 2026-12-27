<script lang="ts">
  import { base } from '$app/paths';
  import Reserve from './Reserve.svelte';
  import Forces from './Forces.svelte';
  import { deities } from '$lib/ui/deities';
  import { resolve } from '$app/paths';
  import Palette from '@lucide/svelte/icons/palette';
  import Book from '@lucide/svelte/icons/book-open';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import Menu from '@lucide/svelte/icons/menu';
  import History from '@lucide/svelte/icons/history';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Expand from '@lucide/svelte/icons/maximize-2';
  import Info from '@lucide/svelte/icons/info';
  import Landmark from '@lucide/svelte/icons/landmark';
  import User from '@lucide/svelte/icons/user';
  import Coins from '@lucide/svelte/icons/coins';
  import Users from '@lucide/svelte/icons/users';
  import { onMount, tick } from 'svelte';
  import type { Screen } from './controller';
  import type { Action } from '../engine';
  import type { Place } from '../engine/types';
  import {
    atAction,
    board,
    projection,
    placementWarning,
    countAltars,
  } from './board';
  import { label, phase, detail, optionCard, source } from './decisions';
  import { effects } from './descriptions';
  import { data, placeArt, portrait, where } from './library';
  import { colors } from './setup';
  import PlacementBoard from './PlacementBoard.svelte';
  import RoundActions from './RoundActions.svelte';
  import RoundScreen from './RoundScreen.svelte';
  import ActionDock from './ActionDock.svelte';
  import PlayerRail from './PlayerRail.svelte';
  import PlayerSheet from './PlayerSheet.svelte';
  import PlaceSheet from './PlaceSheet.svelte';
  import { standings } from './layouts/balance';
  import Balance from './layouts/Balance.svelte';
  import BalanceTiles from './layouts/BalanceTiles.svelte';
  import Gallery from './layouts/Gallery.svelte';
  import GalleryTiles from './layouts/GalleryTiles.svelte';
  import Folio from './layouts/Folio.svelte';
  import List from './layouts/List.svelte';
  import { themes } from './themes/registry';
  import ThemePicker from './ThemePicker.svelte';
  import Grid from './layouts/Grid.svelte';
  import Sheet from './Sheet.svelte';
  import Card from './Card.svelte';
  import HandSheet from './HandSheet.svelte';
  import Options from './Options.svelte';
  import EventLog from './EventLog.svelte';
  import Guide from './Guide.svelte';
  let {
    screen,
    submit,
    cover,
    online = false,
    changeTheme,
  }: {
    online?: boolean;
    changeTheme?: (id: string | null) => void;
    screen: Screen;
    submit: (action: Action, piece?: string) => void;
    cover: () => void;
  } = $props();
  let v = $derived(screen.view),
    actor = $derived(v.actor!);
  let balance = $derived(screen.theme.layout === 'balance');
  let gallery = $derived(screen.theme.layout === 'gallery');
  let folio = $derived(screen.theme.layout === 'list');
  let tiles = $derived(board(v, screen.names, screen.visited, screen.log));

  let selected = $state<Place>();
  let at = $derived(selected ?? v.contest?.at);
  let tile = $derived(tiles.find((t) => t.at === at));
  let target = $derived(at ? atAction(v.options, at) : undefined);
  let seat = $state(0);
  let track = $state<number>();
  let inspecting = $state<Place>();
  let inspected = $derived(tiles.find((t) => t.at === inspecting));
  let titles = $derived({
    theme: 'Mon thème',
    overview: 'Vue d’ensemble',
    player: screen.names[seat],
    all: 'Tous les joueurs',
    place: where(at ?? 0),
    market: 'Marché du Palais',
    hand: 'Ma main',
    options: source(v) || phase(v),
    menu: 'Menu',
    log: 'Journal public',
    rules: 'Règles du jeu',
    cards: 'Collection de cartes',
  });
  const menuItems = [
    ['overview', Expand],
    ['all', Users],
    ['theme', Palette],
    ['market', Landmark],
    ['log', History],
    ['rules', Book],
    ['cards', Cards],
  ] as const;
  let visibleItems = $derived(
    menuItems.filter(([name]) => {
      if (name === 'theme') return themes.length > 1;
      if (name === 'overview' || name === 'all') return v.contest || balance;
      return true;
    }),
  );
  let panel = $state<keyof typeof titles | null>(null);
  let pending = $state.raw<Action | null>(null);
  let hint = $derived(
    v.window === 'intention'
      ? 'Choisissez un lieu pour y poser un Prêtre.'
      : '',
  );
  function person(i: number) {
    seat = i;
    panel = 'player';
  }
  function choose(n: Place) {
    if (v.window === 'intention') {
      selected = n;
      panel = gallery || balance ? null : 'place';
      return;
    }
    if (at === n || !atAction(v.options, n)) {
      inspecting = n;
    }
    if (atAction(v.options, n)) selected = n;
  }
  async function closePlacement() {
    const previous = selected;
    selected = undefined;
    await tick();
    const tile = document.querySelector<HTMLElement>(
      `.game button[data-at="${previous}"]`,
    );
    tile?.focus({ preventScroll: true });
    tile?.scrollIntoView({ block: 'center' });
  }
  function ask(a: Action) {
    if (
      a.decision.kind === 'preach' &&
      (panel !== 'place' ||
        a.decision.at !== selected ||
        !v.options.includes(a))
    )
      return;
    pending = a;
  }
  function close() {
    if (pending) pending = null;
    else panel = null;
  }
  onMount(() => {
    if (v.contest) return;
    if (
      v.window === 'select' ||
      v.window === 'give' ||
      v.window === 'loseAltar' ||
      v.window === 'keep'
    )
      panel = 'options';
  });
</script>

{#snippet dock()}
  <ActionDock
    {screen}
    {target}
    {ask}
    hand={() => (panel = 'hand')}
    options={() => (panel = 'options')}
    player={() => person(actor)}
  />
{/snippet}
{#if v.contest}
  <RoundScreen {screen} {tiles} open={(name) => (panel = name)}>
    <RoundActions {screen} {submit} />
  </RoundScreen>
{:else if balance}
  <Balance
    {screen}
    {tiles}
    {selected}
    close={closePlacement}
    {choose}
    {person}
    {dock}
    {ask}
    {submit}
    inspect={(n) => (inspecting = n)}
    open={(name) => (panel = name)}
  />
{:else if gallery && v.window === 'intention' && selected}
  <PlacementBoard
    {online}
    {screen}
    choice={{ at: selected, choose, close: closePlacement, submit }}
  />
{:else if gallery}
  <Gallery
    {screen}
    {tiles}
    selected={at}
    {choose}
    {dock}
    {person}
    open={(name) => (panel = name)}
    pray={() => {
      const prayer = v.options.find((a) => a.decision.kind === 'pray');
      if (prayer) ask(prayer);
    }}
  />
{:else if folio}
  <Folio
    {screen}
    {tiles}
    selected={at}
    {choose}
    {dock}
    bind:track
    open={(name) => (panel = name)}
    {person}
  />
{:else}
  <main>
    <header class="line between">
      <button
        class="logo title"
        aria-label="Menu de la partie"
        onclick={() => (panel = 'menu')}
        ><img alt="" src={base + '/rune.svg'} width="21" />CULTE</button
      >
      <div class="phase fill ellipsis" aria-live="polite">
        Tour {v.turn} <span>◆</span>
        {phase(v)}
      </div>
      <button
        class="icon"
        aria-label="Journal public"
        onclick={() => (panel = 'log')}><History size={21} /></button
      >
      <button class="icon" aria-label="Menu" onclick={() => (panel = 'menu')}
        ><Menu size={23} /></button
      >
    </header>
    <PlayerRail {screen} player={person} all={() => (panel = 'all')} />
    <section class="city scroll" aria-label="La cité éternelle">
      <div class="centerpart">
        <div class="heading line between">
          <h2>
            <button
              class="title"
              aria-label="Agrandir le plateau"
              onclick={() => {
                track = undefined;
                panel = 'overview';
              }}
              >La cité éternelle
              <Expand size={16} /></button
            >
          </h2>
          <button class="eyebrow" onclick={() => (panel = 'all')}
            ><span class="ellipsis">PJ · {screen.names[v.first]}</span></button
          >
        </div>
        <Grid {screen} {tiles} selected={at} {choose} />
      </div>
      <div class="side">
        <div class="summary">
          {#if at && tile}
            {#key at}
              <button class="detail" onclick={() => (panel = 'place')}>
                <img alt="" src={placeArt(at, screen.theme)} />
                <div class="fill">
                  <div class="line between">
                    <h3>{where(at)}</h3>
                    <span class="line aqua"
                      ><User size={15} />{data.places[at].minFollowers}<Info
                        size={16}
                      /></span
                    >
                  </div>
                  <p>{effects['L' + at]}</p>
                  {#if v.window === 'intention' && !v.options.some(({ decision: d }) => d.kind === 'preach' && d.at === at)}
                    <small class="gold">{placementWarning(tile)}</small>
                  {:else if tile.people.length}
                    <p class="line wrap">
                      {#each tile.people as p (p.seat)}<b style:color={p.tone}
                          >{p.name} <Forces {p} total /></b
                        >{/each}
                    </p>
                  {/if}
                  <small>Voir la fiche ›</small>
                </div>
              </button>
            {/key}
          {:else}
            <div class="empty line">
              <img src={base + '/rune.svg'} alt="" width="26" />
              <div class="fill">
                <b>{hint || 'Touchez un lieu pour le consulter.'}</b>
                <p class="muted small">Touchez un lieu pour voir son effet.</p>
              </div>
            </div>
          {/if}
          {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
        </div>
        <div class="links line between">
          <button onclick={() => (panel = 'market')}
            ><Landmark size={17} /> Palais</button
          >
          <button class="fill" onclick={() => (panel = 'log')}
            ><span class="ellipsis"
              >{screen.log.at(-1)?.lines[0] ?? 'Journal de la partie'}</span
            ><ChevronRight size={16} /></button
          >
        </div>
      </div>
    </section>
    <footer class="scroll">
      {@render dock()}
    </footer>
  </main>{/if}
{#if pending}
  {@const action = pending}
  {@const card = optionCard(v, action)}
  <Sheet
    title={action.decision.kind === 'preach'
      ? 'Pose payante'
      : 'Confirmer le choix'}
    compact={action.decision.kind === 'preach'}
    {close}
  >
    <div class="stack">
      {#if card}<Card id={card} />{/if}
      {#if action.decision.kind === 'takeEffect' || action.decision.kind === 'prayerEffect'}<img
          class="effect"
          src={placeArt(action.decision.at, screen.theme)}
          alt=""
        />
        <h3>{where(action.decision.at)}</h3>{/if}
      <h3>{label(v, action)}</h3>
      {#if action.decision.kind === 'preach'}
        {@const cost = projection(v, action)}
        {#if cost}
          <strong
            >{v.pieces[action.decision.piece].value === 'patriarch'
              ? 'Patriarche · force après paiement'
              : 'Prêtre'}
            {cost.force}</strong
          >
          {#if cost.paid}<p class="warning" role="alert">
              Attention, cette {v.players[actor].placements + 1}ᵉ pose coûte {cost.paid}
              Fidèle. Il vous en restera {cost.followers}.
            </p>{/if}
          <p>
            Influence {cost.from} → {cost.to}{cost.tithe
              ? ' · Dîme de ' + cost.tithe + ' pièce(s)'
              : ''}
          </p>
        {/if}
      {/if}
      {#if detail(v, action)}<p>{detail(v, action)}</p>{/if}
      {#if action.decision.kind === 'ability' || action.decision.kind === 'play'}<small
          >Après confirmation, les choix suivants seront obligatoires.</small
        >{/if}
      <button class="primary" onclick={() => submit(action)}
        >Confirmer <ChevronRight size={19} /></button
      >
      <button class="secondary" onclick={close}>Annuler</button>
    </div>
  </Sheet>
{:else if panel}
  <Sheet title={titles[panel]} {close}>
    {#if panel === 'theme'}
      <ThemePicker
        current={screen.choice}
        personal
        cancel={() => (panel = 'menu')}
        apply={(id) => {
          changeTheme?.(id);
          close();
        }}
      />
    {:else if panel === 'player'}
      <div class="stack">
        <button
          class="secondary full"
          onclick={() => {
            track = seat;
            panel = 'overview';
          }}><Expand size={17} />Repérer sur le plateau</button
        >
        <PlayerSheet {screen} index={seat} />
        <button class="secondary full" onclick={() => (panel = 'all')}
          >Tous les joueurs</button
        >
      </div>
    {:else if panel === 'overview'}
      <div class="stack">
        <div
          class="track line wrap"
          role="group"
          aria-label="Repérer un joueur"
        >
          {#each v.players as p, i (p.color)}
            {@const color = colors[p.color]}
            <button
              style:--tone={color.tone}
              aria-pressed={track === i}
              onclick={() => (track = track === i ? undefined : i)}
            >
              {color.symbol}
              {screen.names[i]}
            </button>
          {/each}
        </div>
        <small aria-live="polite">
          {#if track === undefined}Touchez un pseudo pour repérer ses lieux.
          {:else}
            {@const count = tiles.filter((t) =>
              t.people.some((p) => p.seat === track),
            ).length}
            {screen.names[track]} · {count}
            {count > 1 ? 'lieux occupés' : 'lieu occupé'}
          {/if}
        </small>
        {#if balance}
          <BalanceTiles
            {tiles}
            {screen}
            {track}
            current={v.window === 'intention' ? standings(v, tiles) : undefined}
            choose={(n) =>
              v.window === 'intention' ? choose(n) : (inspecting = n)}
          />
        {:else if gallery}
          <GalleryTiles
            {tiles}
            {screen}
            {track}
            choose={(n) =>
              v.window === 'intention' ? choose(n) : (inspecting = n)}
          />
        {:else if folio}<List {tiles} {screen} {track} {choose} />{:else}<Grid
            {tiles}
            {screen}
            overview
            {track}
            choose={(n) =>
              v.window === 'intention' ? choose(n) : (inspecting = n)}
          />{/if}
      </div>
    {:else if panel === 'all'}
      <div class="stack">
        <small>Touchez un pseudo pour ses Prêtres, cartes et aptitudes.</small>
        {#each v.players as p, i (p.color)}
          {@const color = colors[p.color]}
          <button
            class="pane profile"
            style:--tone={color.tone}
            onclick={() => person(i)}
          >
            <img class="avatar" alt="" src={portrait(p.rune, screen.theme)} />
            <div class="fill">
              <strong style:color={color.tone}
                >{color.symbol}
                {screen.names[i]}{v.first === i ? ' · PJ' : ''}</strong
              >
              <p>
                {deities[p.rune]} · {p.power} PD · {p.invocations
                  ? 'Ténèbres'
                  : 'Lumière'}
              </p>
              <p class="line">
                <User size={15} />{p.followers}
                <Coins size={15} />{p.coins}
                <Users size={15} />{p.crowds}
              </p>
              <small
                >{countAltars(v, i)}/5 Autels · {p.crowds}/4 Foules · {p.invocations}/2
                Inv.<br />{p.miracles} Miracle(s) · {p.intrigues} Intrigue(s)<br
                />
                <Reserve {screen} seat={i} />
                {#if p.thresholds.length}<br /><b class="aqua"
                    >Seuil provisoire atteint</b
                  >{/if}</small
              >
            </div>
            <ChevronRight size={18} />
          </button>
        {/each}
        <small>Réserve · {v.bank} pièces · {v.crowds} Foules</small>
      </div>
    {:else if panel === 'place' && tile}
      <PlaceSheet
        {screen}
        {tile}
        ask={(a) => (projection(v, a)?.paid ? ask(a) : submit(a))}
      />
    {:else if panel === 'market' || panel === 'hand'}
      {#if panel === 'hand' && v.contest}<Reserve {screen} seat={actor} />{/if}
      <HandSheet {v} market={panel === 'market'} {ask} />
    {:else if panel === 'log'}<EventLog {screen} />
    {:else if panel === 'options'}<Options {screen} {ask} />
    {:else if panel === 'rules' || panel === 'cards'}<Guide
        theme={screen.theme}
        page={panel}
      />
    {:else}
      <div class="stack game-menu">
        <button class="primary" onclick={close}>Retour au plateau</button>
        {#each visibleItems as [name, Icon] (name)}
          <button class="secondary" onclick={() => (panel = name)}>
            {#if balance}<Icon size={19} />{/if}
            {titles[name]}
            {#if balance}<ChevronRight size={16} />{/if}
          </button>
        {/each}
        <button
          class="secondary"
          onclick={() => {
            close();
            cover();
          }}
          >{#if balance}<Lock size={19} />{/if}Masquer ma main</button
        >
        {#if !online}<a href={resolve('/')} class="gold">Retour à l’accueil</a
          >{/if}
        <small
          >{screen.theme.name} · {screen.warning ||
            (online
              ? 'Partie en ligne · Sauvegarde sur le serveur.'
              : 'Sauvegarde automatique sur cet appareil après chaque décision.')}</small
        >
      </div>
    {/if}
  </Sheet>
{/if}

{#if inspected}
  <Sheet title={where(inspected.at)} close={() => (inspecting = undefined)}>
    <PlaceSheet {screen} tile={inspected} />
  </Sheet>
{/if}

<style>
  main {
    height: 100svh;
    height: 100dvh;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    max-width: 660px;
    margin: auto;
    padding-top: env(safe-area-inset-top);
  }
  header {
    border-bottom: 1px solid var(--line);
    padding-left: 12px;
    gap: 0;
  }
  .logo {
    color: var(--text);
    font-size: 1.28rem;
    letter-spacing: 0.07em;
    margin-right: 8px;
  }
  .phase {
    font-weight: bold;
    text-align: center;
    font-size: 0.94rem;
  }
  .phase span {
    color: var(--accent);
    font-size: 0.65rem;
  }
  .city {
    padding: 0 12px 10px;
    min-width: 0;
  }
  .heading {
    min-height: 48px;
  }
  h2 {
    font-size: clamp(0.94rem, 4.2vw, 1.3rem);
  }
  h2 button {
    font: inherit;
  }
  h2 :global(svg) {
    color: var(--gold);
  }
  .track button {
    font-weight: bold;
    color: var(--tone);
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--tone);
    overflow-wrap: anywhere;
  }
  .track [aria-pressed='true'] {
    color: #10131d;
    background: var(--tone);
  }
  .heading .eyebrow {
    max-width: 42%;
    letter-spacing: 0.03em;
  }
  .summary {
    margin-top: 12px;
  }
  .detail,
  .empty {
    width: 100%;
    text-align: left;
    overflow: hidden;
    border: 1px solid var(--line);
    background: #191d2c;
    border-radius: 8px;
  }
  .detail {
    display: flex;
    align-items: stretch;
    gap: 0;
    animation: arrive 0.16s;
  }
  .detail img {
    width: 25%;
    object-fit: cover;
    min-height: 100px;
    max-height: 170px;
    mask-image: linear-gradient(90deg, black 65%, transparent);
  }
  .detail > .fill {
    padding: 10px 11px 9px 5px;
  }
  .detail p,
  .detail small {
    display: block;
    margin-top: 5px;
    font-size: 0.92rem;
    line-height: 1.22;
  }
  .detail b {
    margin-right: 8px;
  }
  .detail small {
    font-size: 0.83rem;
  }
  .empty {
    padding: 14px;
    gap: 15px;
  }
  .links {
    margin-top: 4px;
    color: var(--muted);
    font-size: 0.89rem;
  }
  .links button:first-child {
    color: var(--gold);
  }
  .links .fill {
    justify-content: end;
  }
  footer {
    background: linear-gradient(155deg, #232438, #131622);
    border-top: 1px solid var(--border);
    padding: 7px 12px max(10px, env(safe-area-inset-bottom));
    box-shadow: 0 -4px 20px #0005;
    max-height: 40dvh;
  }
  .effect {
    width: 100%;
    height: 145px;
    object-fit: cover;
    border-radius: 6px;
  }
  .profile {
    text-align: left;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }
  @media (max-width: 365px) {
    .logo {
      font-size: 1rem;
    }
    .logo img {
      width: 16px;
    }
    .phase {
      font-size: 0.8rem;
    }
    header {
      padding-left: 8px;
    }
    .city {
      padding-inline: 9px;
    }
    footer {
      padding-inline: 9px;
    }
  }
  @media (min-width: 1000px) {
    main {
      max-width: 1150px;
      padding-inline: 2vw;
    }
    .city {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }
    .side {
      padding-top: 48px;
    }
    .summary {
      margin-top: 0;
    }
    .detail {
      display: block;
    }
    .detail img {
      width: 100%;
      mask-image: none;
    }
    .detail > .fill {
      padding: 14px;
    }
    .detail p {
      font-size: 1rem;
    }
  }
</style>
