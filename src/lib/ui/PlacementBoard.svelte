<script lang="ts">
  import { tick } from 'svelte';
  import { resolve } from '$app/paths';
  import PriestChoice from './PriestChoice.svelte';
  import { effects } from './descriptions';
  import X from '@lucide/svelte/icons/x';
  import Info from '@lucide/svelte/icons/info';
  import type { Action } from '../engine';
  import Arrow from '@lucide/svelte/icons/arrow-right';
  import Locate from '@lucide/svelte/icons/locate-fixed';
  import Sparkle from '@lucide/svelte/icons/sparkle';
  import type { Place } from '../engine/types';
  import type { Screen } from './controller';
  import type { Placement, Report } from './resolution';
  import { board } from './board';
  import { placeArt, portrait, where } from './library';
  import { colors } from './setup';
  import { deities } from './deities';
  import BalanceTiles from './layouts/BalanceTiles.svelte';
  import GalleryTiles from './layouts/GalleryTiles.svelte';
  import Forces from './Forces.svelte';
  import Reserve from './Reserve.svelte';
  import PlaceSheet from './PlaceSheet.svelte';
  import Sheet from './Sheet.svelte';

  let {
    screen,
    online = false,
    choice,
    review,
    reveal,
  }: {
    screen: Screen;
    online?: boolean;
    choice?: {
      at: Place;
      choose: (at: Place) => void;
      close: () => void;
      submit: (action: Action) => void;
    };
    review?: { placement: Placement; page: Report; next: () => void };
    reveal?: () => void;
  } = $props();

  let Tiles = $derived(
    screen.theme.layout === 'balance' ? BalanceTiles : GalleryTiles,
  );
  let v = $derived(screen.view);
  let tiles = $derived(board(v, screen.names, screen.visited));
  // Le moteur connaît déjà le prochain siège pendant la lecture du coup.
  let actor = $derived(review?.placement.actor ?? v.actor!);
  let player = $derived(v.players[actor]);
  let turnLabel = $derived(
    /^[aeiouyàâäéèêëîïôöùûü]/i.test(screen.names[actor])
      ? 'Tour d’'
      : 'Tour de ',
  );
  let inspecting = $state<Place>();
  let inspected = $derived(tiles.find((t) => t.at === inspecting));
  let reserveOpen = $state(false);
  let active: HTMLElement;
  function center() {
    const city = active.closest('.city');
    if (!city) return;
    const space = city.clientHeight - active.offsetHeight;
    city.scrollTop +=
      active.getBoundingClientRect().top -
      city.getBoundingClientRect().top -
      Math.max(10, space / 2);
  }
  function locate(node: HTMLElement) {
    active = node;
    void tick().then(() => {
      if (node.isConnected) center();
    });
  }
</script>

{#snippet identity()}
  <img class="avatar" alt="" src={portrait(player.rune, screen.theme)} />
  <div class="fill">
    <div class="eyebrow">{deities[player.rune]}</div>
    <h2>{turnLabel}<b>{screen.names[actor]}</b></h2>
    {#if review}
      {@const token = v.pieces[review.placement.piece]}
      <span
        >{token.value === 'patriarch' ? 'Patriarche' : 'Prêtre ' + token.value} posé</span
      >
    {:else if !choice}
      <small>{reveal ? 'Main masquée' : 'Choix en cours…'}</small>
    {/if}
  </div>
{/snippet}

<main style:--tone={colors[player.color].tone}>
  <header class="line">
    {#if review || choice}
      <button
        class="fill"
        onclick={center}
        aria-label={choice
          ? 'Revenir au lieu choisi'
          : 'Revenir à la dernière pose'}
        >Tour {review?.page.turn ?? v.turn} · Placement <Locate
          size={17}
        /></button
      >
    {:else}
      <b class="fill"
        >Tour {v.turn} · {screen.phase?.kind === 'trade'
          ? 'Commerce'
          : screen.phase?.kind === 'prayer'
            ? 'Prière'
            : screen.phase?.kind === 'celebration'
              ? 'Célébration'
              : 'Placement'}</b
      >
    {/if}
    <button class="gold" onclick={() => (reserveOpen = true)}>Réserve</button>
    {#if !online}<a class="gold" href={resolve('/')}>Accueil</a>{/if}
  </header>
  {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  {#if !review && !choice}
    <div class="actor line" aria-live="polite">
      {@render identity()}
      {#if reveal}
        <button class="primary reveal" onclick={reveal}
          >{screen.solo
            ? 'Reprendre'
            : 'Je suis ' + screen.names[actor]}</button
        >
      {/if}
    </div>
  {/if}
  <div class="scroll city">
    <Tiles
      {screen}
      {tiles}
      selected={choice?.at}
      expandedAt={choice?.at ?? review?.placement.at}
      choose={choice?.choose ?? ((at) => (inspecting = at))}
    >
      {#snippet expanded(tile)}
        {#if review || choice}
          <section {@attach locate}>
            {#if choice}
              <div
                class="hero picking"
                style:--picture={'url(' + placeArt(tile.at, screen.theme) + ')'}
              >
                <div class="line">
                  <button
                    class="line fill details"
                    aria-label={'Détails du lieu · ' + where(tile.at)}
                    onclick={() => (inspecting = tile.at)}
                  >
                    <b class="number">{tile.at}</b>
                    <h1>{where(tile.at)}</h1>
                    <Info size={16} />
                  </button>
                  <button
                    class="close"
                    aria-label="Fermer la tuile"
                    onclick={choice.close}><X size={19} /></button
                  >
                </div>
                <p>{effects['L' + tile.at]}</p>
              </div>
            {:else}
              <button
                class="hero line full"
                onclick={() => (inspecting = tile.at)}
                style:--picture={'url(' + placeArt(tile.at, screen.theme) + ')'}
              >
                <b class="number">{tile.at}</b>
                <h1 class="fill">{where(tile.at)}</h1>
                <span class="badge"
                  ><Sparkle size={13} fill="currentColor" /> Dernière pose</span
                >
              </button>
            {/if}
            <div class="roster">
              {#each tile.people as p (p.seat)}
                <div class="line row" style:--color={p.tone}>
                  <div class="fill line wrap">
                    <b>{p.name}</b>
                    {#if choice}
                      <small>{v.players[p.seat].power} PD</small>
                    {:else if review && p.seat === actor}
                      <small
                        >Influence {review.placement.influence.before} → {review
                          .placement.influence.after}</small
                      >
                    {/if}
                  </div>
                  <div class="pieces">
                    <Forces {p} discs placedPiece={review?.placement.piece} />
                  </div>
                  <span class="muted">=</span><strong>{p.influence}</strong>
                </div>
              {:else}
                <small class="cost">Aucune présence ici.</small>
              {/each}
              {#each review?.page.lines.slice(1) ?? [] as line, i (i + line)}<small
                  class="cost">{line}</small
                >{/each}
            </div>
            {#if choice}
              <PriestChoice
                {screen}
                {tile}
                {identity}
                submit={choice.submit}
                close={choice.close}
              />
            {:else if review}
              <div class="line actor" aria-live="polite">
                {@render identity()}
                <button class="primary" onclick={review.next}
                  >OK <Arrow size={17} /></button
                >
              </div>
            {/if}
          </section>
        {/if}
      {/snippet}
    </Tiles>
  </div>
</main>
{#if inspected}
  <Sheet title={where(inspected.at)} close={() => (inspecting = undefined)}>
    <PlaceSheet {screen} tile={inspected} />
  </Sheet>
{:else if reserveOpen}
  <Sheet
    title={'Réserve · ' + screen.names[actor]}
    close={() => (reserveOpen = false)}
  >
    <Reserve {screen} seat={actor} snapshot={review?.page.resources?.reserve} />
    {#if review?.page.resources}
      {@const r = review.page.resources}
      <p class="stats">
        {r.followers} Fidèles · {r.coins} Pièces · {r.crowds} Foules · {r.cards} Cartes
      </p>
    {/if}
  </Sheet>
{/if}

<style>
  main {
    height: 100dvh;
    max-width: 740px;
    margin: auto;
    display: flex;
    flex-direction: column;
    padding-top: env(safe-area-inset-top);
    overflow-wrap: anywhere;
  }
  header {
    padding: 2px 11px;
    gap: 14px;
    min-height: 53px;
    flex: none;
    border-bottom: 1px solid var(--line);
    font-size: 0.9rem;
  }
  header .fill {
    justify-content: start;
    font-weight: bold;
  }
  .city {
    min-height: 0;
    padding: 10px 10px max(10px, env(safe-area-inset-bottom));
    overflow-anchor: none;
  }
  .hero {
    background:
      linear-gradient(90deg, #090a10b0, transparent 70%),
      linear-gradient(0deg, #1b1c23, transparent 70%),
      var(--picture) center 42% / cover;
    min-height: 70px;
    text-align: left;
    padding: 9px 11px;
  }
  .picking {
    padding-block: 3px 9px;
    text-shadow: 0 1px 5px #000;
  }
  .picking p {
    font-size: 0.83rem;
  }
  .details {
    justify-content: start;
    text-align: left;
  }
  .close {
    margin-right: -7px;
  }
  .close :global(svg) {
    width: 30px;
    height: 30px;
    padding: 5px;
    border: 1px solid #b2a693ab;
    background: #100e16db;
    border-radius: 50%;
  }
  .hero h1 {
    font: bold 1.45rem var(--title);
    text-shadow: 0 1px 5px #000;
  }
  .badge,
  .number {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ink);
    background: var(--target);
  }
  .number {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    font: bold 1rem var(--title);
  }
  .badge {
    gap: 4px;
    padding: 5px 7px;
    font-size: 0.65rem;
    letter-spacing: 0.06em;
    font-weight: 700;
    text-transform: uppercase;
    border-radius: 5px;
  }
  .roster {
    padding: 0 12px 6px;
  }
  .row {
    min-height: 42px;
    font-size: 0.9rem;
    padding-block: 2px;
  }
  .row + .row {
    border-top: 1px solid var(--line);
  }
  .row b,
  .row strong {
    color: var(--color);
  }
  .row strong {
    font: bold 1.25rem var(--title);
    min-width: 22px;
    text-align: right;
  }
  .row small {
    font-size: 0.76rem;
  }
  .row .fill {
    gap: 2px 8px;
  }
  .pieces {
    max-width: 48%;
    text-align: right;
    --disc: 30px;
  }
  .actor {
    padding: 12px 13px;
    gap: 11px;
    background: linear-gradient(
      115deg,
      color-mix(in srgb, var(--tone) 9%, var(--surface)),
      var(--surface) 80%
    );
    border-top: 1px solid #705f47;
    font-size: 0.85rem;
  }
  .avatar {
    width: 44px;
    height: 44px;
    flex: none;
    object-position: center 30%;
  }
  h2 {
    font: bold 1.22rem var(--title);
    margin: 1px 0;
  }
  h2 b,
  .eyebrow {
    color: var(--tone);
  }
  .eyebrow {
    font-size: 0.7rem;
  }
  .reveal {
    max-width: 43%;
    overflow-wrap: anywhere;
  }
  .stats,
  .cost {
    display: block;
    padding: 5px 0;
  }
  @media (max-width: 365px) {
    header {
      padding-inline: 8px;
      gap: 9px;
      font-size: 0.8rem;
    }
    .city {
      padding-inline: 7px;
    }
    .actor,
    .hero {
      padding-inline: 9px;
      gap: 8px;
    }
    h2 {
      font-size: 1.07rem;
    }
    .actor .primary {
      padding: 7px 10px;
      gap: 4px;
    }
    .avatar {
      height: 39px;
      width: 39px;
    }
    .pieces {
      --disc: 26px;
    }
    .roster {
      padding-inline: 9px;
    }
    .row {
      gap: 5px;
    }
    .row strong {
      min-width: 14px;
    }
    .hero h1 {
      font-size: 1.2rem;
    }
    .badge {
      font-size: 0.6rem;
      letter-spacing: 0.02em;
    }
  }
</style>
