<script lang="ts">
  import { base } from '$app/paths';
  import type { Screen } from './controller';
  import PlaceRecap from './PlaceRecap.svelte';
  import { recaps } from './resolution';
  import { placeArt, cardInfo } from './library';
  let { screen }: { screen: Screen } = $props();
  let log = $derived(screen.log);
  let turn = $derived(log.findLast((e) => e.resolution)?.turn);
  let places = $derived(turn === undefined ? [] : recaps(log, turn));
</script>

<div class="stack">
  {#if places.length}
    <h3>Résolution · Tour {turn}</h3>
    {#each places.toReversed() as place (place.at)}
      <PlaceRecap {place} {screen} />
    {/each}
    <h3>Historique complet</h3>
  {/if}
  {#each log.toReversed() as item (item.revision)}
    <article class="line">
      {#if item.card || item.at}
        <img
          alt=""
          loading="lazy"
          src={item.card
            ? cardInfo(item.card).art
            : placeArt(item.at!, screen.theme)}
        />
      {:else}<img alt="" src={base + '/rune.svg'} class="mark" />{/if}
      <div class="fill">
        <small class="gold">Tour {item.turn} · {item.revision}</small>
        {#each item.lines as line, i (i + line)}<p>{line}</p>{/each}
      </div>
    </article>
  {:else}<p>
      La partie commence. Les actions publiques apparaîtront ici.
    </p>{/each}
</div>

<style>
  article {
    border-bottom: 1px solid var(--line);
    padding-bottom: 10px;
    align-items: start;
    gap: 12px;
  }
  img {
    width: 65px;
    height: 56px;
    object-fit: cover;
    border-radius: 5px;
  }
  .mark {
    object-fit: contain;
    padding: 7px;
  }
  p + p {
    color: var(--muted);
    font-size: 0.92rem;
  }
</style>
