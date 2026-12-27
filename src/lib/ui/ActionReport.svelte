<script lang="ts">
  import { base } from '$app/paths';
  import Reserve from './Reserve.svelte';
  import { vignette } from './layouts/atlas';
  import type { Place } from '../engine/types';
  import type { Report } from './resolution';
  import type { Screen } from './controller';
  import { placeArt, portrait, where, cardInfo } from './library';
  import { effects } from './descriptions';
  import { colors } from './setup';
  import { deities } from './deities';
  let {
    page,
    screen,
    theme,
    next,
  }: {
    page: Report;
    screen: Screen;
    theme: Screen['theme'];
    next: () => void;
  } = $props();
  let player = $derived(
    page.actor === undefined ? undefined : screen.view.players[page.actor],
  );
  let card = $derived(page.card ? cardInfo(page.card) : undefined);
  let art = $derived(
    page.at
      ? placeArt(page.at, theme)
      : (card?.art ??
          (player
            ? portrait(player.rune, theme)
            : base + '/obsidienne/city.webp')),
  );
</script>

<main aria-live="polite">
  <div class="dispatch">
    <header class="line">
      {#if player}
        <img
          class="avatar"
          style:border-color={colors[player.color].tone}
          src={portrait(player.rune, theme)}
          alt=""
        />
      {/if}
      <div class="fill">
        <div class="eyebrow">
          Tour {page.turn}{#if player}
            · {screen.names[page.actor!]} · {deities[player.rune]}{/if}
        </div>
        <h1>{page.title}</h1>
      </div>
    </header>
    <div class="scroll">
      {#if page.tradeBalance !== undefined}<div class="change line between">
          <b>Solde final</b><strong
            >{page.tradeBalance}
            {page.tradeBalance === 1 ? 'pièce' : 'pièces'}</strong
          >
        </div>{:else}<figure>
          {#if theme.layout === 'list' && page.at}
            <div class="art" style={vignette(page.at as Place)}></div>
          {:else}
            <img src={art} alt="" class={{ portrait: !page.at && !card }} />
          {/if}
          {#if page.at}
            <figcaption>
              <span>{String(page.at).padStart(2, '0')}</span>{where(page.at)}
            </figcaption>
          {:else if card}
            <figcaption>{card.title}</figcaption>
          {/if}
        </figure>{/if}
      <section>
        {#each page.lines as line, i (i)}
          <p
            class:purchase={page.tradeBalance !== undefined &&
              line.includes(' · −')}
            class:sale={page.tradeBalance !== undefined &&
              line.includes(' · +')}
          >
            {line}
          </p>
        {/each}
      </section>
      {#if page.influence}
        <div class="change line between">
          <b>Influence sur ce lieu</b>
          <strong>{page.influence.before} → {page.influence.after}</strong>
        </div>
      {/if}
      {#if card}
        <div class="panel line">
          {#if page.at}<img src={card.art} alt="" />{/if}
          <div>
            <h2>{card.kind} · {card.title}</h2>
            {#if !page.lines.some( (line) => line.includes(card.text) )}{card.text}{/if}
            {#if card.note}<small>{card.note}</small>{/if}
          </div>
        </div>
      {/if}
      {#if page.resources && page.actor !== undefined}
        <div class="panel">
          <h2>{screen.names[page.actor]} · Après le coup</h2>
          <div class="stats">
            <span><b>{page.resources.followers}</b>Fidèles</span>
            <span><b>{page.resources.coins}</b>Pièces</span>
            <span><b>{page.resources.crowds}</b>Foules</span>
            <span><b>{page.resources.cards}</b>Cartes</span>
          </div>
          <Reserve
            {screen}
            seat={page.actor}
            snapshot={page.resources.reserve}
            size={39}
          />
        </div>
      {/if}
      {#if page.at && !page.lines.some( (line) => line.includes(effects['L' + page.at]) )}
        <details>
          <summary>Effet du lieu</summary>
          {effects['L' + page.at]}
        </details>
      {/if}
    </div>
    <button class="primary full" onclick={next}>OK</button>
  </div>
</main>

<style>
  section p.purchase,
  section p.sale {
    padding: 10px;
    border-radius: 8px;
  }
  section p.purchase {
    background: #452930;
    color: #ffb1b8;
  }
  section p.sale {
    background: #163b31;
    color: #94e6be;
  }

  main {
    grid-template-columns: minmax(0, 1fr);
    height: 100dvh;
    max-width: 640px;
    margin: auto;
    padding: max(14px, env(safe-area-inset-top)) clamp(14px, 4vw, 24px)
      max(14px, env(safe-area-inset-bottom));
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    align-items: center;
  }
  .dispatch {
    display: grid;
    max-height: 100%;
    border: 1px solid var(--border);
    border-radius: 14px;
    background: var(--paper, var(--surface));
    padding: clamp(12px, 3vw, 20px);
    box-shadow: 0 12px 64px #0004;
    animation: arrive 0.16s ease-out;
    grid-template-rows: auto minmax(0, 1fr) auto;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    overflow-wrap: anywhere;
  }
  header .avatar {
    width: 54px;
    height: 54px;
  }
  h1 {
    font-size: clamp(1.2rem, 4vw, 1.65rem);
    margin-top: 4px;
  }
  figure {
    margin: 0;
    position: relative;
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid var(--border);
    background: var(--surface);
  }
  .art,
  figure img {
    display: block;
    width: 100%;
    height: clamp(98px, 17dvh, 170px);
    object-fit: cover;
  }
  figure .portrait {
    object-position: center 30%;
  }
  figcaption {
    position: absolute;
    inset: auto 0 0;
    padding: 48px 16px 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    background: linear-gradient(transparent, #090c16ed);
    color: #fff7de;
    font: 700 1.55rem var(--title);
  }
  figcaption span {
    border: 1px solid #edcd88;
    border-radius: 50%;
    padding: 7px;
    color: #ffdfa0;
    font: 700 1rem var(--body);
  }
  section {
    padding: 6px 2px;
  }
  p {
    line-height: 1.4;
    padding: 9px 0;
  }
  p + p {
    border-top: 1px solid var(--border);
  }
  p:first-child {
    font-size: 1.13rem;
    font-weight: bold;
  }
  .change,
  .panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 10px;
    line-height: 1.4;
  }
  .change {
    color: var(--target);
    background: color-mix(in srgb, var(--target) 9%, var(--surface));
  }
  strong {
    font-size: 1.35rem;
    white-space: nowrap;
  }
  .panel img {
    width: 26%;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 6px;
  }
  h2 {
    color: var(--accent);
    font-size: 1rem;
    margin-bottom: 5px;
  }
  small {
    display: block;
    color: var(--muted);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    text-align: center;
    font-size: 0.86rem;
  }
  .stats b {
    display: block;
    font-size: 1.25rem;
  }
  .stats span + span {
    border-left: 1px solid var(--border);
  }
  button {
    min-height: 50px;
  }
</style>
