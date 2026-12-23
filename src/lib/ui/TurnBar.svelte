<script lang="ts">
  import Reserve from './Reserve.svelte';
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { Screen } from './controller';
  import { labels } from './session';
  import { portrait } from './library';
  import { board } from './board';
  import PlacementBoard from './PlacementBoard.svelte';
  import RoundScreen from './RoundScreen.svelte';
  let {
    screen,
    turn,
    play,
  }: {
    screen: Screen;
    turn: NonNullable<Screen['bot']>;
    play: () => void;
  } = $props();
  let name = $derived(screen.names[turn.actor]);
  let player = $derived(screen.view.players[turn.actor]);
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    clearTimeout(timer);
    if (!screen.view.contest && !document.hidden)
      timer = setTimeout(play, 3000);
  }
  onMount(() => {
    schedule();
    return () => clearTimeout(timer);
  });
</script>

<svelte:document onvisibilitychange={schedule} />
{#snippet actor()}
  <div class="stack turn">
    <div class="eyebrow divider">
      Tour {screen.view.turn} · {labels[turn.role]}
    </div>
    <div class="actor line">
      <img class="avatar" src={portrait(player.rune, screen.theme)} alt="" />
      <div class="fill" aria-live="polite">
        {#if screen.effectOffer === 'winner'}
          <h2>Récompense du lieu</h2>
          <p>{name} peut prendre l’effet ou y renoncer.</p>
        {:else if screen.effectOffer === 'community'}
          <h2>Communauté</h2>
          <p>{name} peut prendre l’effet à la place de l’Aumône.</p>
        {:else if screen.view.contest}
          <h2>
            {screen.view.contest.result ? 'Effet du lieu' : 'Ronde'} · {name}
          </h2>
        {:else}
          <h2>{name} joue…</h2>
        {/if}
      </div>
    </div>
    <Reserve {screen} seat={turn.actor} />
    {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  </div>
{/snippet}
{#if screen.view.contest}
  <RoundScreen
    {screen}
    tiles={board(screen.view, screen.names, screen.visited, screen.log)}
  >
    {@render actor()}
    <div class="confirm">
      <button class="primary full" onclick={play}>OK</button>
    </div>
  </RoundScreen>
{:else if screen.phase?.kind === 'placement'}
  <PlacementBoard {screen} />
{:else}
  <main class="stack">
    {@render actor()}<a class="gold" href={resolve('/')}>Accueil</a>
  </main>
{/if}

<style>
  .confirm {
    padding: 0 10px 10px;
  }
  .turn {
    padding: 10px;
    border-top: 1px solid var(--line);
  }
  main {
    max-width: 560px;
    min-height: 100dvh;
    margin: auto;
    padding: 20px;
    align-content: center;
  }
  .actor {
    justify-content: center;
    gap: 12px;
    overflow-wrap: anywhere;
  }
  .actor img {
    width: 60px;
    height: 60px;
    flex-shrink: 0;
  }
</style>
