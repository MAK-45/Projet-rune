<script lang="ts">
  import { data, placeArt } from './library';
  import { effects } from './descriptions';
  import { pieceLabel, priority, type Tile } from './board';
  import type { Screen } from './controller';
  import Card from './Card.svelte';
  let { screen, tile }: { screen: Screen; tile: Tile } = $props();
  let v = $derived(screen.view);
  let at = $derived(tile.at);
  let place = $derived(data.places[at]);
</script>

<div class="stack">
  <img src={placeArt(at, screen.theme)} alt="" />
  <div class="line between">
    <b class="gold">{tile.status}</b><span>Aumône · {place.alms} pièce(s)</span>
  </div>
  <p>{effects['L' + at]}</p>
  <small
    >Prêcher · {place.minFollowers} Fidèles minimum<br />Prier · {place.minCrowds ===
    null
      ? 'indisponible'
      : place.minCrowds + ' Foule(s) minimum'}</small
  >
  {#if v.contest?.at === at}<p class="aqua">{priority(v, screen.names)}</p>{/if}
  <h3>Influence</h3>
  {#each tile.people as p (p.seat)}
    <div class="pane stack">
      <strong style:color={p.tone}
        >{p.symbol}
        {p.name} · {p.influence}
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
  img {
    width: 100%;
    max-height: 210px;
    object-fit: cover;
    border-radius: 6px;
  }
</style>
