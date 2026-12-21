<script lang="ts">
  import Forces from './Forces.svelte';
  import Priest from './Priest.svelte';
  import PlaceRecap from './PlaceRecap.svelte';
  import { vignette } from './layouts/atlas';
  import { data, placeArt } from './library';
  import { effects } from './descriptions';
  import { pieceLabel, priority, type Tile } from './board';
  import type { Screen } from './controller';
  import Card from './Card.svelte';
  import type { Action } from '../engine';
  import { placementSummary, placementWarning, projection } from './board';
  let {
    screen,
    tile,
    ask,
  }: {
    screen: Screen;
    tile: Tile;
    ask?: (a: Action) => void;
  } = $props();
  let v = $derived(screen.view);
  let at = $derived(tile.at);
  let place = $derived(data.places[at]);
</script>

<div class="stack">
  {#if screen.theme.layout === 'list'}<div
      class="engraving"
      style={vignette(at)}
    ></div>{:else}
    <img src={placeArt(at, screen.theme)} alt="" />{/if}
  <div class="line between">
    <b class="gold">{tile.status}</b><span
      >Aumône · {place.alms} pièce{place.alms > 1 ? 's' : ''}</span
    >
  </div>
  {#if tile.recap}<PlaceRecap place={tile.recap} {screen} />{/if}
  <p>{effects['L' + at]}</p>
  <small
    >Prêcher · {tile.placement?.minimum === 0 && place.minFollowers
      ? 'Seuil levé par votre Personnalité'
      : place.minFollowers
        ? place.minFollowers + ' Fidèles minimum avant la pose'
        : 'Accès libre'}<br />Prier · {place.minCrowds === null
      ? 'indisponible'
      : place.minCrowds +
        ' Foule' +
        (place.minCrowds > 1 ? 's' : '') +
        ' minimum'}</small
  >
  {#if v.contest?.at === at}<p class="aqua">{priority(v, screen.names)}</p>{/if}
  {#if ask && v.window === 'intention'}
    {@const choices = v.options.filter(
      (a) => a.decision.kind === 'preach' && a.decision.at === at,
    )}
    {#if choices.length}<h3>Choisir un Prêtre</h3>{/if}
    {#if tile.placement}<strong
        >{tile.placement.rank}{tile.placement.rank === 1 ? 'ʳᵉ' : 'ᵉ'} pose · {placementSummary(
          tile,
        )}</strong
      >{/if}
    {#each choices as action (action)}
      {#if action.decision.kind === 'preach'}
        {@const impact = projection(v, action)}
        {@const token = v.pieces[action.decision.piece]}
        {@const owner = v.players[token.seat]}
        <button class="secondary between" onclick={() => ask?.(action)}>
          <Priest
            rune={owner.rune}
            color={owner.color}
            value={token.value === 'patriarch' ? owner.patriarch : token.value}
            chief={token.value === 'patriarch'}
          />
          <strong>{pieceLabel(v, action.decision.piece)}</strong>
          {#if impact}<span
              >Influence {impact.from} → {impact.to}{impact.paid
                ? ' · −1 Fidèle'
                : ''}</span
            >{/if}
        </button>
      {/if}
    {:else}<p class="warning">
        {placementWarning(tile)}
      </p>
      {@const alternatives = [
        ...new Set(
          v.options.flatMap(({ decision: d }) =>
            d.kind === 'preach' ? [d.at] : [],
          ),
        ),
      ].sort((a, b) => a - b)}
      {#if alternatives.length}<p>
          Lieux encore accessibles · {alternatives
            .map((n) => data.places[n].name)
            .join(', ')}.
        </p>{/if}
    {/each}
  {/if}
  <h3>Influence</h3>
  {#each tile.people as p (p.seat)}
    <div class="pane stack">
      <strong style:color={p.tone}
        >{p.symbol}
        {p.name} · <Forces {p} total />
        {v.celebrating === p.seat ? '(en Célébration)' : ''}</strong
      >
      {#each p.markers as [id, piece] (id)}<span
          >{pieceLabel(v, id)}{piece.zone.kind === 'altar'
            ? ' · force ' + v.players[p.seat].altar
            : ''}</span
        >{/each}
    </div>
  {:else}<p class="muted">Aucune présence ici.</p>{/each}
  {#if at === 10}
    <h3>Palais</h3>
    {#each v.market as id, i ('slot' + i)}
      {#if id}<Card {id} />{:else}<p>Emplacement {i + 1} vide</p>{/if}
    {/each}
  {/if}
</div>

<style>
  .engraving {
    aspect-ratio: 3/1;
    border: 4px double var(--border);
  }
  img {
    width: 100%;
    max-height: clamp(92px, 17dvh, 170px);
    object-fit: cover;
    border-radius: 6px;
  }
</style>
