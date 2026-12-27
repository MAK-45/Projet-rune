<script lang="ts">
  import { base } from '$app/paths';
  import Reserve from './Reserve.svelte';
  import { deities } from '$lib/ui/deities';
  import { resolve } from '$app/paths';
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import type { Screen } from './controller';
  import { portrait, placeArt, cardInfo, where } from './library';
  import { colors } from './setup';
  let {
    screen,
    reveal,
  }: {
    screen: Screen;
    reveal: () => void;
  } = $props();
  let actor = $derived(screen.view.actor!),
    p = $derived(screen.view.players[actor]);
  let contest = $derived(screen.view.contest);
  let last = $derived(screen.log.at(-1)),
    art = $derived(
      contest
        ? placeArt(contest.at, screen.theme)
        : last?.card
          ? cardInfo(last.card).art
          : placeArt(last?.at ?? 16, screen.theme),
    );
</script>

<main class="transfer" style:--tone={colors[p.color].tone}>
  <section class="stack center">
    <h3 class="line title">
      <img src={base + '/rune.svg'} width="21" alt="" /> CULTE · Tour {screen
        .view.turn}
    </h3>
    {#if contest || last}
      <div
        class="recent"
        style:background-image={'linear-gradient(transparent 15%,#0d0e1bee 90%),url(' +
          art +
          ')'}
      >
        {#if contest}
          <small>Résolution · {contest.result ? 'Bénéfices' : 'Ronde'}</small>
          <b>{contest.at} · {where(contest.at)}</b>
        {:else if last}
          <b>{last.lines[0]}</b
          >{#if last.actor !== undefined && last.resources?.reserve}<Reserve
              {screen}
              seat={last.actor}
              snapshot={last.resources.reserve}
            />{/if}
          {#if last.lines.length > 1}<small>{last.lines.at(-1)}</small>{/if}
        {/if}
      </div>
    {/if}
    <img class="avatar" src={portrait(p.rune, screen.theme)} alt="" />
    <div class="divider eyebrow">
      {screen.solo ? 'À vous de jouer' : 'Passez l’écran à'}
    </div>
    <h1>{screen.names[actor]}</h1>
    <p>{colors[p.color].symbol} {deities[p.rune]} · {p.power} PD</p>
    <p class="line muted"><Lock size={16} /> Main masquée</p>
    <button class="primary full" onclick={reveal}
      >{screen.solo
        ? 'Afficher ma main'
        : 'Je suis ' + screen.names[actor]}</button
    >
    <a href={resolve('/')} class="gold">Accueil</a>
  </section>
</main>

<style>
  main {
    min-height: 100dvh;
    background:
      linear-gradient(#0b101f96, #0d0e1a 72%),
      url('/obsidienne/city.webp') center 40% / cover;
    display: grid;
    align-items: center;
    padding: 24px;
  }
  section {
    width: min(100%, 410px);
    margin: auto;
    justify-items: center;
    animation: arrive 0.18s;
  }
  .avatar {
    width: 106px;
    height: 106px;
    box-shadow:
      0 0 0 4px #13141d,
      0 0 0 5px var(--border);
    margin: 14px auto;
  }
  .recent {
    position: relative;
    display: grid;
    align-content: end;
    background-size: cover;
    background-position: center;
    min-height: 132px;
    width: 100%;
    border-radius: 8px;
    border: 1px solid var(--border);
    padding: 16px;
    color: #fff7e7;
    text-shadow: 0 2px 6px black;
  }
  h1 {
    color: var(--tone);
    overflow-wrap: anywhere;
    max-width: 100%;
  }
  h3 {
    letter-spacing: 0.1em;
    color: var(--gold);
  }
  .line {
    justify-content: center;
  }
  .divider {
    width: 100%;
  }
  button {
    overflow-wrap: anywhere;
  }
</style>
