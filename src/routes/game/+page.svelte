<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { getTable } from '$lib/ui/context';
  import type { Screen } from '$lib/ui/controller';
  import type { Action } from '$lib/engine';
  import type { Cue } from '$lib/ui/storage';
  import TurnBar from '$lib/ui/TurnBar.svelte';
  import Board from '$lib/ui/Board.svelte';
  import PassScreen from '$lib/ui/PassScreen.svelte';
  import SessionEnd from '$lib/ui/SessionEnd.svelte';
  import Moment from '$lib/ui/Moment.svelte';
  import { variables } from '$lib/ui/themes/registry';
  import { reports, type Report } from '$lib/ui/resolution';
  let pages = $state.raw<Report[]>([]);
  const table = getTable();
  let screen = $state.raw<Screen | null>(null),
    moment = $state.raw<Cue | null>(null);
  let ready = $state(false),
    problem = $state('');
  let animationTheme = $state.raw<Screen['theme']>();
  let theme = $derived(
    (moment || pages.length) && animationTheme ? animationTheme : screen?.theme,
  );
  let timer: ReturnType<typeof setTimeout>;
  function stopAnimation() {
    clearTimeout(timer);
    moment = null;
  }
  function show(cues: Cue[], index = 0) {
    moment = cues[index] ?? null;
    if (moment)
      timer = setTimeout(
        () => show(cues, index + 1),
        moment.kind === 'pose' ? 650 : 1000,
      );
  }
  function cover() {
    stopAnimation();
    if (screen) screen = table.cover();
  }

  function changeTheme(id: string | null) {
    screen = table.setSeatTheme(id);
  }
  function submit(a: Action) {
    if (moment || !screen || screen.covered) return;
    advance(() => table.submit(a));
  }
  function advance(move: () => Screen | null) {
    if (!screen || moment) return;
    const revision = screen.view.revision;
    try {
      animationTheme = screen.theme;
      screen = move();
      const recent = screen?.log.filter((e) => e.revision > revision) ?? [];
      pages = reports(screen?.log ?? [], revision);
      if (pages.length) return;
      if (
        !document.documentElement.classList.contains('still') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        show(recent.flatMap((e) => e.cues));
    } catch {
      problem = 'Décision non disponible. La partie a été protégée.';
      cover();
    }
  }
  onMount(() => {
    screen = table.load();
    ready = true;
    return () => {
      clearTimeout(timer);
      table.cover();
    };
  });
</script>

<svelte:head><title>La cité · CULTE</title></svelte:head>
<svelte:window onblur={cover} onpagehide={cover} />
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) cover();
  }}
/>
{#if problem}<button class="warning full" onclick={() => (problem = '')}
    >{problem} · Fermer</button
  >{/if}
{#if screen && theme}
  <div class="skin game" data-scheme={theme.scheme} style={variables(theme)}>
    {#if pages.length}
      {#key pages[0]}
        <main class="report stack" aria-live="polite">
          <div class="eyebrow">
            Tour {pages[0].turn} · Résolution · Lieu {pages[0].at}
          </div>
          <h1>{pages[0].title}</h1>
          <div class="scroll stack">
            {#each pages[0].lines as line, i (i)}<p>{line}</p>{/each}
          </div>
          <button class="primary full" onclick={() => (pages = pages.slice(1))}
            >OK</button
          >
        </main>
      {/key}
    {:else if moment}{#key moment}<Moment
          cue={moment}
          skip={stopAnimation}
        />{/key}{:else if screen.view.outcome}
      <SessionEnd {screen} />
    {:else if screen.bot}
      {@const turn = screen.bot}
      {#if !problem}{#key turn.revision}
          <TurnBar
            {screen}
            {turn}
            play={() => advance(() => table.playBot(turn))}
          />
        {/key}{/if}
    {:else if screen.covered}
      <PassScreen
        {changeTheme}
        {screen}
        reveal={() => {
          if (screen?.view.actor !== undefined)
            screen = table.reveal(screen.view.actor);
        }}
      />
    {:else}
      {#key screen.view.revision}<Board
          {screen}
          {submit}
          {cover}
          {changeTheme}
        />{/key}
    {/if}
  </div>
{:else if ready}
  <section class="stack center">
    <h1>CULTE</h1>
    <p>{table.warning || 'Aucune partie en cours sur cet appareil.'}</p>
    <a class="primary" href={resolve('/setup')}>Nouvelle partie</a><a
      href={resolve('/')}>Accueil</a
    >
  </section>
{/if}

<style>
  section {
    margin: auto;
    min-height: 100svh;
    align-content: center;
    max-width: 420px;
    padding: 20px;
  }

  .report {
    max-width: 620px;
    margin: auto;
    padding: clamp(16px, 5vw, 36px);
    height: 100dvh;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    gap: 16px;
  }
  .report .scroll {
    align-content: start;
  }
  .report p {
    line-height: 1.55;
    font-size: 1.1rem;
    border-bottom: 1px solid var(--border);
    padding: 12px 0;
    overflow-wrap: anywhere;
  }
  .report p:first-child {
    font-weight: bold;
    font-size: 1.22rem;
  }
  .report button {
    min-height: 54px;
  }
</style>
