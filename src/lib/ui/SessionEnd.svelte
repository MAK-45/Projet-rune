<script lang="ts">
  import { deities } from '$lib/ui/deities';
  import { resolve } from '$app/paths';
  import type { Screen } from './controller';
  import { colors } from './setup';
  import { countAltars } from './board';
  import { ways, portrait } from './library';
  import EventLog from './EventLog.svelte';
  let { screen, online = false }: { screen: Screen; online?: boolean } =
    $props();
  let v = $derived(screen.view),
    result = $derived(v.outcome!);
  let seats = $derived(
    v.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.power - a.p.power),
  );
</script>

<main class="stack">
  <img
    src={portrait(v.players[result.winner].rune, screen.theme)}
    alt=""
    class="avatar"
  />
  <div class="eyebrow divider">Victoire · Tour {v.turn}</div>
  <h1>{screen.names[result.winner]}</h1>
  <h3 class="aqua">{result.ways.map((w) => ways[w]).join(' et ')}</h3>
  <p>
    La plus forte PD parmi les joueurs ayant atteint un seuil remporte la
    partie.
  </p>
  {#each seats as { p, i } (p.color)}
    <article class="pane stack">
      <strong style:color={colors[p.color].tone}
        >{screen.names[i]} · {deities[p.rune]} · {p.power} PD</strong
      >
      <p>
        {countAltars(v, i)}/5 Autels · {p.crowds}/4 Foules · {p.invocations}/2
        Invocations
      </p>
    </article>
  {/each}
  {#if !online}<a class="primary" href={resolve('/setup')}>Nouvelle partie</a>
    <a class="secondary" href={resolve('/')}>Accueil</a>{:else}<p>
      Ouvrez le menu du salon pour quitter la table ou préparer une revanche.
    </p>{/if}
  <details>
    <summary>Journal de la partie</summary><EventLog {screen} />
  </details>
</main>

<style>
  main {
    max-width: 560px;
    min-height: 100svh;
    align-content: center;
    text-align: center;
    margin: auto;
    padding: 30px 16px;
  }
  .avatar {
    width: 112px;
    height: 112px;
    justify-self: center;
    box-shadow: 0 0 30px #f8b95277;
    animation: arrive 0.2s;
  }
  h1 {
    overflow-wrap: anywhere;
  }
  details {
    text-align: left;
  }
</style>
