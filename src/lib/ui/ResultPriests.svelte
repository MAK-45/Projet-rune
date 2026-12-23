<script lang="ts">
  import Priest from './Priest.svelte';
  import type { Screen } from './controller';
  import type { Recap } from './resolution';
  import { resultPriests, type Reserve } from './priests';
  let {
    snapshot,
    seat,
    player,
    place,
    name,
  }: {
    name: string;
    snapshot: Reserve;
    seat: number;
    player: Screen['view']['players'][number];
    place: Recap;
  } = $props();
  let moves = $derived(
    place.entries
      .flatMap((e) => e.resolution?.movements ?? [])
      .filter((m) => m.seat === seat),
  );
  let rack = $derived(resultPriests(snapshot, moves));
  let before = $derived(
    rack.available.length - moves.reduce((n, m) => n + (m.ready ? 1 : -1), 0),
  );
</script>

<div class="tokens">
  <div class="group">
    <strong>Prêtres disponibles</strong>
    <span
      >{#if moves.length}<small>{before} →</small>{/if}
      <b>{rack.available.length}</b></span
    >
  </div>
  <div class="group">
    <div>
      En main · {name}
      {#if rack.arrivals}<small class="plus"
          >De retour ou reçus · +{rack.arrivals}</small
        >{/if}
    </div>
    <div class="rack">
      {#each rack.available as token, i (i)}
        <span class="disc" class:arrived={token.arrived}>
          <Priest
            rune={player.rune}
            color={player.color}
            value={token.value}
            chief={token.chief}
          />
          {#if token.arrived}<i>+</i>{/if}
        </span>
      {:else}<small>Aucun</small>{/each}
    </div>
  </div>
  {#if rack.departed.length}
    <div class="group departure">
      <div class="minus">
        Indisponible{rack.departed.length > 1 ? 's' : ''} · −{rack.departed
          .length}
      </div>
      <div class="rack">
        {#each rack.departed as token (token.id)}
          <span class="disc departed" title={token.label}>
            <Priest
              rune={player.rune}
              color={player.color}
              value={token.value}
              chief={token.chief}
            /><i>−</i>
          </span>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .tokens {
    display: grid;
    gap: 8px;
    margin-top: 10px;
    padding: 10px;
    background: var(--base);
    border: 1px solid var(--line);
    border-radius: 10px;
    font-size: 0.9rem;
  }
  .group,
  .rack {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }
  .group {
    justify-content: space-between;
  }
  strong {
    color: var(--gold);
  }
  b {
    font-size: 1.2rem;
  }
  small {
    color: var(--muted);
  }
  .plus {
    display: block;
    color: #90f4c3;
  }
  .minus {
    color: #ffa3a7;
  }
  .departure {
    border-top: 1px solid var(--line);
    padding-top: 7px;
  }
  .rack {
    gap: 15px;
    padding: 8px 5px;
    --disc: 38px;
  }
  .disc {
    display: inline-flex;
    position: relative;
    border-radius: 50%;
  }
  .arrived {
    --light: #55ffad;
  }
  .departed {
    --light: #ff475c;
  }
  .arrived,
  .departed {
    outline: 2px solid var(--light);
    outline-offset: 1px;
  }
  .arrived::before,
  .departed::before {
    content: '';
    position: absolute;
    inset: -2px;
    border-radius: 50%;
    pointer-events: none;
    box-shadow: 0 0 10px 2px var(--light);
    opacity: 0.55;
    animation: priest-glow 1.4s ease-in-out infinite alternate;
  }
  i {
    background: var(--light);
    color: #101219;
    border: 1px solid #18181c;
    position: absolute;
    bottom: -6px;
    right: -6px;
    font: bold 17px/18px Arial;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    text-align: center;
  }
</style>
