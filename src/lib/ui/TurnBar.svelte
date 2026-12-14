<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { Screen } from './controller';
  import { labels } from './session';
  import Atlas from './layouts/Atlas.svelte';
  import { board } from './board';
  import { portrait } from './library';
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
  let last = $derived(screen.log.at(-1));
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(play, 550);
  }
  onMount(() => {
    schedule();
    return () => clearTimeout(timer);
  });
</script>

<svelte:document onvisibilitychange={schedule} />
{#if screen.theme.layout === 'list'}
  <div class="watch">
    <div inert>
      <Atlas
        {screen}
        tiles={board(screen.view, screen.names, screen.visited)}
        overview
      />
    </div>
    <section class="center">
      <div class="eyebrow divider">
        Tour {screen.view.turn} · {labels[turn.role]}
      </div>
      <h2 aria-live="polite">{screen.names[turn.actor]} joue…</h2>
      {#if last}<p>{last.lines.at(-1)}</p>{/if}
      {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
      <a class="gold" href={resolve('/')}>Accueil</a>
    </section>
  </div>
{:else}<main class="center stack">
    <div class="eyebrow divider">
      Tour {screen.view.turn} · {labels[turn.role]}
    </div>
    <img class="avatar" src={portrait(player.rune)} alt="" />
    <h1 aria-live="polite">{screen.names[turn.actor]} joue…</h1>
    {#if last}<p class="muted">{last.lines.at(-1)}</p>{/if}
    {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
    <a class="gold" href={resolve('/')}>Accueil</a>
  </main>{/if}

<style>
  .watch {
    background: #113836;
    min-height: 100dvh;
    display: grid;
    align-content: center;
    justify-items: center;
  }
  .watch > div,
  .watch section {
    width: min(100%, 58dvh, 680px);
  }
  .watch section {
    background: var(--paper);
    border-block: 4px double var(--border);
    padding: 10px 14px 0;
  }
  .watch h2 {
    margin-block: 5px;
  }
  main {
    min-height: 100dvh;
    align-content: center;
    justify-items: center;
    gap: 18px;
    padding: 24px;
    background:
      linear-gradient(#101221ba, #10121f 80%),
      url('/obsidienne/city.webp') center/cover;
  }
  h1 {
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  img {
    width: 88px;
    height: 88px;
  }
  a {
    padding: 14px;
  }
</style>
