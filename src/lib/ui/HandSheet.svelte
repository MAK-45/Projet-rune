<script lang="ts">
  import type { Action, View } from '../engine';
  import Card from './Card.svelte';
  import { cardInfo } from './library';
  import { label, optionCard } from './decisions';
  let {
    v,
    market = false,
    ask,
  }: { v: View; market?: boolean; ask: (a: Action) => void } = $props();
  let ids = $derived(market ? v.market : v.hand);
  function reason(id: string) {
    const c = cardInfo(id);
    if (market)
      return v.window === 'trade'
        ? 'Achat indisponible avec ce solde.'
        : 'Achetez pendant le commerce ou obtenez un Privilège au Palais.';
    if (c.sealed && !v.players[v.actor!].invocations)
      return 'Sceau noir · Ténèbres ou Duplicité nécessaires pour jouer.';
    return v.window === 'round'
      ? 'Coût, cible ou condition non satisfaits.'
      : 'Jeu réservé à votre passage en ronde.';
  }
</script>

<div class="stack">
  {#if market}<p>Pièces disponibles · {v.players[v.actor!].coins}</p>{:else}
    <p>
      Votre main est privée. Les autres joueurs voient uniquement vos nombres de
      cartes par famille.
    </p>
  {/if}
  {#each ids as id, i (id ?? 'slot' + i)}
    {#if id}
      {@const actions = v.options.filter((a) => optionCard(v, a) === id)}
      <Card {id} reason={actions.length ? '' : reason(id)} />
      {#each actions as action (action)}<button
          class="primary"
          onclick={() => ask(action)}>{label(v, action)}</button
        >{/each}
    {:else}<div class="pane muted">Emplacement {i + 1} vide</div>{/if}
  {:else}<div class="pane stack">
      <h3>Votre main est vide</h3>
      <p>
        Les Ruines donnent un Miracle. Le Quartier noble permet de choisir une
        Intrigue.
      </p>
    </div>
  {/each}
  <p class="muted">
    Pioches · {v.piles.miracle} Miracles · {v.piles.intrigue} Intrigues · {v
      .piles.privilege} Privilèges
  </p>
</div>
