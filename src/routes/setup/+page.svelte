<script lang="ts">
  import { base } from '$app/paths';
  import { deities } from '$lib/ui/deities';
  import { resolve } from '$app/paths';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ArrowUpDown from '@lucide/svelte/icons/arrow-up-down';
  import { getTable } from '$lib/ui/context';
  import {
    colors,
    issue,
    configure,
    runes,
    seats,
    swapColor,
  } from '$lib/ui/setup';
  import { data, portrait } from '$lib/ui/library';
  import SeatEditor from '$lib/ui/SeatEditor.svelte';
  import Sheet from '$lib/ui/Sheet.svelte';
  import type { Color } from '$lib/engine/types';

  import { themes, themeFor, variables } from '$lib/ui/themes/registry';
  let theme = $state.raw(themeFor());
  const table = getTable();
  let players = $state(seats(2));
  let seed = $state('');
  let problem = $derived(issue(players, seed));
  let saved = $state(false);
  let confirm = $state(false);
  let starting = $state(false);
  let warning = $state('');
  onMount(() => {
    theme = table.deviceTheme();
    saved = !!table.load();
    warning = table.warning;
  });
  function resize(count: number) {
    if (count === players.length) return;
    const fresh = seats(count);
    const used = players.slice(0, count).map((p) => p.color);
    players = fresh.map((p, i) => {
      if (players[i]) return players[i];
      const color = (Object.keys(colors) as Color[]).find(
        (x) => !used.includes(x),
      )!;
      used.push(color);
      return {
        ...p,
        id: Math.max(...players.map((row) => row.id)) + 1 + i,
        color,
        rune: 'random',
      };
    });
  }
  function begin() {
    if (problem || starting) return;
    starting = true;
    const { config, names, roles, choices } = configure(
      players,
      seed,
      () => crypto.getRandomValues(new Uint32Array(1))[0],
    );
    table.start(
      config,
      names,
      crypto.getRandomValues(new Uint32Array(3)).join('-'),
      roles,
      choices,
    );
    void goto(resolve('/game'));
  }
</script>

<svelte:head><title>Nouvelle partie · CULTE</title></svelte:head>
<div
  class="skin setup"
  data-layout={theme.layout}
  data-scheme={theme.scheme}
  style={variables(theme)}
>
  <main>
    <header class="line between">
      <a href={resolve('/')} class="icon" aria-label="Retour à l’accueil"
        ><ChevronLeft /></a
      >
      <div class="line title">
        <img src={base + '/rune.svg'} alt="" width="22" /> CULTE
      </div>
      <span></span>
    </header>
    <section class="stack">
      <div class="center stack">
        <div class="divider eyebrow">Sur cet appareil</div>
        <h1>Nouvelle partie</h1>
        <p class="muted">
          De 2 à 5 joueurs. Pour jouer en solo, choisissez une IA pour chaque
          adversaire.
        </p>
      </div>
      <div class="line" role="group" aria-label="Nombre de joueurs">
        {#each [2, 3, 4, 5] as count (count)}
          <button
            class={[
              'fill',
              {
                gilded: players.length === count,
                secondary: players.length !== count,
              },
            ]}
            aria-pressed={players.length === count}
            onclick={() => resize(count)}>{count}</button
          >
        {/each}
      </div>
      {#if players.length === 5}<small
          >À cinq, prévoyez davantage de temps pour les rondes.</small
        >{/if}
      <div class="line between">
        <h2>Joueurs</h2>
        <button
          class="gold"
          onclick={() =>
            players.forEach((p, i) => (p.rune = seats(players.length)[i].rune))}
          >Divinités conseillées</button
        >
      </div>
      {#each players as player, i (player.id)}
        {@const color = colors[player.color]}
        <article style:--tone={color.tone}>
          <div class="line">
            <img class="avatar" src={portrait(player.rune, theme)} alt="" />
            <input
              class="fill"
              aria-label={'Pseudo du joueur ' + (i + 1)}
              maxlength="16"
              placeholder={(player.role === 'human' ? 'Joueur ' : 'IA ') +
                (i + 1)}
              autocomplete="off"
              bind:value={player.name}
            />
            <label class="picker" style:color={color.tone}
              >{color.symbol}
              <select
                aria-label={'Couleur du joueur ' + (i + 1)}
                value={player.color}
                onchange={(e) =>
                  swapColor(players, player, e.currentTarget.value as Color)}
              >
                {#each Object.entries(colors) as [key, c] (key)}<option
                    value={key}>{c.symbol} {c.label}</option
                  >{/each}
              </select>
            </label>
          </div>
          <div class="line">
            <button
              class="icon"
              aria-label={'Permuter le siège ' + (i + 1) + ' avec le suivant'}
              onclick={() => {
                const j = (i + 1) % players.length;
                [players[i], players[j]] = [players[j], players[i]];
              }}><ArrowUpDown size={18} /></button
            >
            <select
              aria-label={'Divinité du joueur ' + (i + 1)}
              bind:value={player.rune}
            >
              <option value="random">Divinité aléatoire</option>
              {#each runes as rune (rune)}<option value={rune}
                  >{deities[rune]} · {data.power[rune].light} PD</option
                >{/each}
            </select>
          </div>
          <SeatEditor position={i + 1} bind:role={player.role} />
          {#if themes.length > 1 && player.role === 'human'}
            <label class="line appearance"
              >Thème
              <select
                class="fill"
                aria-label={'Thème du joueur ' + (i + 1)}
                bind:value={player.theme}
              >
                <option value={null}>Appareil · {theme.name}</option>
                {#each themes as t (t.id)}<option value={t.id}>{t.name}</option
                  >{/each}
              </select>
            </label>
          {/if}
        </article>
      {/each}
      <details>
        <summary>Comment jouent les IA ?</summary>
        <p class="muted">
          <strong>Facile</strong> · L’IA choisit au hasard une fois sur quatre. Sinon,
          elle joue comme au niveau moyen.
        </p>
        <p class="muted">
          <strong>Moyen</strong> · L’IA évalue les gains et les coûts visibles de
          chaque action.
        </p>
        <p class="muted">
          <strong>Difficile</strong> · L’IA tient aussi compte des menaces de victoire
          et des ressources à conserver.
        </p>
      </details>
      <details>
        <summary>Ordre de jeu et graine</summary>
        <p class="muted">
          La plus forte Puissance Divine (PD) commence. L’ordre suit ensuite les
          sièges. Une même graine avec la même configuration reproduit le tirage
          initial.
        </p>
        <label
          >Graine facultative<input
            inputmode="numeric"
            placeholder="Aléatoire"
            bind:value={seed}
          /></label
        >
      </details>
      {#if problem}<p class="warning" role="alert">{problem}</p>{/if}
      {#if warning}<p class="warning">{warning}</p>{/if}
      <footer>
        <button
          class="primary full"
          disabled={!!problem || starting}
          onclick={() => {
            if (saved || warning) confirm = true;
            else begin();
          }}>Commencer la partie <ArrowRight size={20} /></button
        >
      </footer>
    </section>
  </main>
  {#if confirm}
    <Sheet title="Nouvelle partie" close={() => (confirm = false)}>
      <div class="stack">
        <p>
          Commencer remplacera toute sauvegarde précédente sur cet appareil.
        </p>
        <button class="primary" onclick={begin}
          >Commencer une nouvelle partie</button
        >
        <button class="secondary" onclick={() => (confirm = false)}
          >Annuler</button
        >
      </div>
    </Sheet>
  {/if}
</div>

<style>
  main {
    min-height: 100svh;
    background:
      linear-gradient(#10122194, #10121f 425px),
      url('/obsidienne/city.webp') top center/cover fixed;
  }
  header {
    height: 64px;
    border-bottom: 1px solid var(--line);
    padding: 0 12px;
    color: var(--gold);
    font-size: 1.28rem;
    letter-spacing: 0.13em;
    background: #111322bd;
  }
  header span {
    width: 48px;
  }
  section {
    max-width: 570px;
    margin: auto;
    padding: 28px 16px 0;
  }
  .center {
    margin-bottom: 10px;
    gap: 7px;
    text-shadow: 0 1px 6px black;
  }
  article {
    padding: 12px;
    border: 1px solid var(--line);
    border-left: 3px solid var(--tone);
    background: linear-gradient(115deg, #292c3efc, #181a2afc);
    border-radius: 9px;
    animation: arrive 0.2s;
  }
  article .line + .line {
    margin-top: 8px;
  }
  .picker {
    position: relative;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 6px;
    border: 1px solid;
    font-size: 1.6rem;
  }
  .picker:focus-within {
    outline: 2px solid var(--focus);
  }
  .picker select {
    opacity: 0;
    position: absolute;
    inset: 0;
    cursor: pointer;
  }
  footer {
    position: sticky;
    bottom: 0;
    padding: 12px 0 max(env(safe-area-inset-bottom), 16px);
    background: #10121ff5;
    z-index: 2;
  }
  details p {
    margin-bottom: 10px;
  }
</style>
