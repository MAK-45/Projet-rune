<script lang="ts">
  import Reserve from './Reserve.svelte';
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { Screen } from './controller';
  import { labels } from './session';
  import { portrait } from './library';
  import { board } from './board';
  import Contest from './Contest.svelte';
  let {
    screen,
    turn,
    play,
  }: {
    screen: Screen;
    turn: NonNullable<Screen['bot']>;
    play: () => void;
  } = $props();
  let player = $derived(screen.view.players[turn.actor]);
  let tile = $derived(
    screen.view.contest &&
      board(screen.view, screen.names, screen.visited).find(
        (t) => t.at === screen.view.contest?.at,
      ),
  );
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(play, 3000);
  }
  onMount(() => {
    schedule();
    return () => clearTimeout(timer);
  });
</script>

<svelte:document onvisibilitychange={schedule} />
<main class="stack">
  <div class="eyebrow divider">
    Tour {screen.view.turn} · {labels[turn.role]}
  </div>
  <div class="actor line">
    <img class="avatar" src={portrait(player.rune, screen.theme)} alt="" />
    <h2 aria-live="polite">{screen.names[turn.actor]} joue…</h2>
  </div>
  <Reserve {screen} seat={turn.actor} />{#if tile}<Contest
      {screen}
      {tile}
    />{/if}
  {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  <a class="gold" href={resolve('/')}>Accueil</a>
</main>

<style>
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
