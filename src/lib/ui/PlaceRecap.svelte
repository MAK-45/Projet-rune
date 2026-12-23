<script lang="ts">
  import RoundAction from './RoundAction.svelte';
  import ResultCards from './ResultCards.svelte';
  import Crown from '@lucide/svelte/icons/crown';
  import Chevron from '@lucide/svelte/icons/chevron-down';
  import { colors } from './setup';
  import {
    roundDecisions,
    notesBySeat,
    verdict,
    type Recap,
  } from './resolution';
  import type { Screen } from './controller';
  import { placeArt, where, cardInfo } from './library';
  import { vignette } from './layouts/atlas';
  import type { Place } from '../engine/types';

  let {
    screen,
    place,
    appearance,
    live = false,
  }: {
    screen: Screen;
    place: Recap;
    appearance?: Screen['theme'];
    live?: boolean;
  } = $props();
  let theme = $derived(appearance ?? screen.theme);
  let showCards = $state(false);
  let score = $derived(place.score);
  let winner = $derived(score?.winner);
  let names = $derived(screen.names);
  let groups = $derived(notesBySeat(place));
  let winnerInRows = $derived(groups.some(([seat]) => seat === winner));
</script>

{#snippet player(seat: number)}
  {@const color = colors[screen.view.players[seat].color]}
  <b style:color={color.tone}>{color.symbol} {names[seat]}</b>
{/snippet}
{#snippet result()}
  {#if score}
    {#if live}
      <div class="verdict">
        {#if winner != null}
          <div class="win">
            <Crown size={18} />
            {@render player(winner)} remporte le lieu
          </div>
        {/if}
        <span>{verdict(score)}</span>
        {#if score.blocked}<b>Inquisition · effets et Aumônes bloqués</b>{/if}
      </div>
    {:else if score.standings.length}
      <div class="divider eyebrow">Influence au décompte</div>
    {/if}
    <div class="forces">
      {#each score.standings as row (row.seat)}
        <span
          >{@render player(row.seat)} · {row.influence}
          <small>({row.power} PD)</small></span
        >
      {/each}
    </div>
    <div class="divider eyebrow">Décisions de la ronde</div>
    {#each roundDecisions(place, names.length) as [seat, decision] (seat)}
      {#if decision && (decision.card || decision.power)}
        <RoundAction {screen} {theme} {seat} {decision} />
      {:else}
        <div class="note">
          <span class="actor">{@render player(seat)}</span>
          <span
            >{decision?.pass != null && !decision.forcedPass
              ? 'Passe'
              : 'Pas de décision'}</span
          >
        </div>
      {/if}
    {/each}
  {/if}
{/snippet}
{#snippet notes()}
  {#each groups as [seat, changes] (seat)}
    <span class="note">
      <span class="actor"
        >{#if seat === winner && !live}<Crown
            size={15}
            aria-label="Vainqueur"
            role="img"
          />{/if}{@render player(seat)}</span
      >
      <span>{changes.join(' · ')}</span>
    </span>
  {/each}
{/snippet}

{#if live}
  <div class="news" aria-live="polite">
    {@render result()}
    {@render notes()}
  </div>
{:else}
  <details class="recap">
    <summary>
      <span class="line heading">
        {#if theme.layout === 'list'}
          <span class="thumb" style={vignette(place.at as Place)}></span>
        {:else}
          <img class="thumb" src={placeArt(place.at, theme)} alt="" />
        {/if}
        <span class="fill">
          <strong>{place.at} · {where(place.at)}</strong>
          <small
            >{score
              ? verdict(score)
              : place.finished
                ? 'Lieu résolu'
                : 'Ronde en cours'}</small
          >
        </span>
        <Chevron size={19} />
      </span>
      {#if winner != null && !winnerInRows}
        <span class="champion"
          ><Crown size={15} aria-label="Vainqueur" role="img" />
          {@render player(winner)}</span
        >
      {/if}
      {#if score?.blocked}<b>Inquisition · effets et Aumônes bloqués</b>{/if}
      {@render notes()}
    </summary>
    <div class="body">
      {@render result()}
      {#if place.entries.at(-1)?.resolution?.totals}
        <details bind:open={showCards}>
          <summary class="line gold"
            ><Chevron size={15} />Fiches après ce lieu</summary
          >
          {#if showCards}<ResultCards {place} {screen} {theme} />{/if}
        </details>
      {/if}
      {#each place.entries as entry (entry.revision)}
        {@const actions = entry.resolution?.highlights ?? entry.lines}
        {#if actions.length}
          <div class="event line">
            {#if entry.card}<img
                class="thumb"
                src={cardInfo(entry.card).art}
                alt=""
              />{/if}
            <div class="fill">
              {#each actions as line, i (i + line)}
                <p>{line}</p>
              {/each}
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </details>
{/if}

<style>
  .recap,
  .news {
    text-align: left;
    overflow-wrap: anywhere;
    line-height: 1.35;
  }
  .recap {
    border: 1px solid var(--line);
    border-radius: 10px;
    background: color-mix(in srgb, var(--surface) 78%, var(--base));
    overflow: hidden;
  }
  summary {
    list-style: none;
    padding: 10px 12px;
    color: var(--text);
    font-size: 0.92rem;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  .heading {
    gap: 12px;
  }
  .heading strong {
    display: block;
    font: bold 1.08rem var(--title);
  }
  .heading :global(svg),
  .verdict {
    color: var(--gold);
  }
  .body details[open] summary :global(svg),
  .recap[open] .heading > :global(svg) {
    transform: rotate(180deg);
  }
  .thumb {
    display: block;
    width: 60px;
    height: 48px;
    object-fit: cover;
    border-radius: 6px;
    border: 1px solid var(--line);
  }
  .champion {
    display: block;
    margin-top: 3px;
  }
  .note {
    display: flex;
    align-items: baseline;
    gap: 8px;
    justify-content: space-between;
    font-size: 0.92rem;
    margin-top: 6px;
  }
  .note .actor {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--gold);
    text-align: left;
    max-width: 45%;
    flex-shrink: 0;
  }
  .actor :global(svg) {
    flex-shrink: 0;
  }
  .body .divider {
    margin: 4px 0 8px;
  }
  .note span {
    text-align: right;
  }
  .body {
    padding: 0 12px 10px;
  }
  .event {
    padding: 8px 0;
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 0.91rem;
  }
  .verdict {
    padding: 8px 0;
  }
  .win {
    font-size: 1.06rem;
    font-weight: bold;
  }
  .verdict span,
  .verdict > b {
    display: block;
    font-size: 0.88rem;
    margin-top: 3px;
  }
  .forces {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    padding-bottom: 8px;
  }
  .news {
    animation: arrive 0.16s ease-out;
  }
</style>
