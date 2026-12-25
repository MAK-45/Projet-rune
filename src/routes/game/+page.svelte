<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { getTable } from '$lib/ui/context';
  import type { Screen } from '$lib/ui/controller';
  import type { Action } from '$lib/engine';
  import type { Cue } from '$lib/ui/storage';
  import ResolutionReport from '$lib/ui/ResolutionReport.svelte';
  import Market from '$lib/ui/Market.svelte';
  import PhaseScreen from '$lib/ui/PhaseScreen.svelte';
  import PlacementBoard from '$lib/ui/PlacementBoard.svelte';
  import ActionReport from '$lib/ui/ActionReport.svelte';
  import TurnBar from '$lib/ui/TurnBar.svelte';
  import Board from '$lib/ui/Board.svelte';
  import PassScreen from '$lib/ui/PassScreen.svelte';
  import SessionEnd from '$lib/ui/SessionEnd.svelte';
  import Moment from '$lib/ui/Moment.svelte';
  import { variables } from '$lib/ui/themes/registry';
  import { phaseReport, reports, type Report } from '$lib/ui/resolution';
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

  function reveal() {
    if (screen?.view.actor !== undefined)
      screen = table.reveal(screen.view.actor);
  }

  function changeTheme(id: string | null) {
    screen = table.setSeatTheme(id);
  }
  function submit(a: Action, piece?: string) {
    if (moment || !screen || screen.covered) return;
    advance(() => table.submit(a, piece));
  }
  function advance(move: () => Screen | null) {
    if (!screen || moment) return;
    const { revision } = screen.view;
    try {
      animationTheme = screen.theme;
      screen = move();
      // Les décisions commerciales de l’IA restent groupées jusqu’au bilan.
      while (
        screen?.bot &&
        (screen.phase?.kind === 'trade' || screen.phase?.kind === 'prayer')
      ) {
        screen = table.playBot(screen.bot);
      }
      const recent = screen?.log.filter((e) => e.revision > revision) ?? [];
      pages = reports(screen?.log ?? [], revision, screen?.solo);
      if (pages.length || recent.some((e) => e.resolution || e.commerce))
        return;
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
    if (screen?.phase && !['trade', 'prayer'].includes(screen.phase.kind))
      pages = [phaseReport(screen.phase)];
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
  <div
    class="skin game"
    data-layout={theme.layout}
    data-scheme={theme.scheme}
    style={variables(theme)}
  >
    {#if pages.length}
      {#key pages[0]}
        {#if pages[0].phase}
          <PhaseScreen
            phase={pages[0].phase}
            {screen}
            {theme}
            names={screen.names}
            next={() => (pages = pages.slice(1))}
          />
        {:else if pages[0].placement}
          <PlacementBoard
            screen={{ ...screen, theme }}
            review={{
              placement: pages[0].placement,
              page: pages[0],
              next: () => (pages = pages.slice(1)),
            }}
          />
        {:else if pages[0].notice}
          <ResolutionReport
            notice={pages[0].notice}
            {screen}
            {theme}
            next={() => (pages = pages.slice(1))}
          />
        {:else}
          <ActionReport
            page={pages[0]}
            {screen}
            {theme}
            next={() => (pages = pages.slice(1))}
          />
        {/if}
      {/key}
    {:else if moment}{#key moment}<Moment
          cue={moment}
          {theme}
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
      {#if screen.phase?.kind === 'placement'}
        <PlacementBoard {screen} {reveal} />
      {:else}
        <PassScreen {screen} {reveal} />
      {/if}
    {:else if screen.view.window === 'trade' || screen.view.window === 'prayer'}<Market
        {screen}
        {submit}
        {cover}
      />{:else}
      {#key screen.view.revision}<Board
          {screen}
          {submit}
          {cover}
          {changeTheme}
        />{/key}{/if}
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
</style>
