<script lang="ts">
  import { browser } from '$app/environment';
  import { base, resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import Book from '@lucide/svelte/icons/book-open';
  import Landmark from '@lucide/svelte/icons/landmark';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Settings from '@lucide/svelte/icons/settings';
  import Play from '@lucide/svelte/icons/play';
  import { getTable } from '$lib/ui/context';
  import Sheet from '$lib/ui/Sheet.svelte';
  import Cover from '$lib/ui/layouts/Cover.svelte';
  import Guide from '$lib/ui/Guide.svelte';
  import ThemePicker from '$lib/ui/ThemePicker.svelte';
  import { themes, themeFor, variables } from '$lib/ui/themes/registry';
  import Online from '$lib/net/Online.svelte';
  let local = $state(false);
  const table = browser ? getTable() : null;
  let theme = $state.raw(themeFor());
  const titles = {
    rules: 'Règles du jeu',
    atlas: 'Les 13 lieux',
    cards: 'Collection de cartes',
    settings: 'Apparence',
  };
  let page = $state<keyof typeof titles | null>(null);
  let resume = $state(''),
    warning = $state(''),
    still = $state(false);
  onMount(() => {
    if (!table) return;
    theme = table.deviceTheme();
    const s = table.load();
    if (s)
      resume = s.view.outcome
        ? 'Voir le résultat'
        : 'Reprendre · Tour ' + s.view.turn;
    warning = table.warning;
    still =
      document.documentElement.classList.contains('still') ||
      localStorageSafe();
  });
  function localStorageSafe() {
    try {
      return localStorage.getItem('rune.ui.still') === '1';
    } catch {
      return false;
    }
  }
  function motion() {
    still = !still;
    document.documentElement.classList.toggle('still', still);
    try {
      localStorage.setItem('rune.ui.still', still ? '1' : '0');
    } catch {
      warning = 'Réglage temporaire sur cet appareil.';
    }
  }
</script>

<svelte:head>
  <title>CULTE · La Cité éternelle</title>
  <meta
    name="description"
    content="Un jeu de stratégie et d’influence pour 2 à 5 joueurs en ligne ou sur le même appareil. Explorez la cité et choisissez votre voie de victoire."
  />
  <link rel="preload" as="image" href={base + '/obsidienne/city.webp'} />
</svelte:head>
{#if !local}
  <Online local={() => (local = true)} />
{:else}
  <button class="secondary full" onclick={() => (local = false)}
    >Jouer en ligne</button
  >
  <div
    class="skin home"
    data-layout={theme.layout}
    data-scheme={theme.scheme}
    style={variables(theme)}
  >
    {#if theme.layout === 'list'}
      <Cover {resume} {warning} open={(name) => (page = name)} />
    {:else}
      <main>
        <div class="art" aria-hidden="true">
          {#each Array.from({ length: 36 }, (_, i) => i + 1) as n (n)}
            <i
              style:left={((n * 37) % 100) + '%'}
              style:bottom={((n * 41) % 65) + '%'}
              style:animation-delay={-n * 0.8 + 's'}
              style:animation-duration={4 + (n % 6) + 's'}
            ></i>
          {/each}
        </div>
        <button
          class="settings"
          aria-label="Apparence"
          onclick={() => (page = 'settings')}><Settings size={22} /></button
        >
        <section class={['center', { saved: !!resume }]}>
          <h1>CULTE</h1>
          <div class="subtitle title divider">
            <span>La Cité éternelle</span>
          </div>
          {#if warning}<p class="warning">{warning}</p>{/if}
          <div class="start">
            {#if resume}
              <a class="enter" href={resolve('/game')}
                ><Play size={18} fill="currentColor" />{resume}</a
              >
              <a class="new" href={resolve('/setup')}>Nouvelle partie</a>
            {:else}
              <a class="enter" href={resolve('/setup')}
                ><Play size={18} fill="currentColor" />Nouvelle partie</a
              >
            {/if}
          </div>
          <nav aria-label="Découvrir le jeu">
            <button onclick={() => (page = 'rules')}><Book />Règles</button>
            <button onclick={() => (page = 'atlas')}><Landmark />Lieux</button>
            <button onclick={() => (page = 'cards')}><Cards />Cartes</button>
          </nav>
        </section>
      </main>{/if}
    {#if page}
      <Sheet title={titles[page]} close={() => (page = null)}>
        {#if page === 'settings'}
          <div class="stack">
            {#if themes.length > 1}<ThemePicker
                current={theme.id}
                cancel={() => (page = null)}
                apply={(id) => {
                  if (id && table) {
                    theme = table.setDeviceTheme(id);
                    warning = table.warning;
                  }
                  page = null;
                }}
              />
            {/if}<button class="secondary" aria-pressed={still} onclick={motion}
              >Réduire les animations · {still ? 'Oui' : 'Non'}</button
            >
            <small
              >La préférence de mouvement réduit de votre appareil reste
              prioritaire.</small
            >
          </div>
        {:else}<Guide {page} {theme} />{/if}
      </Sheet>
    {/if}
  </div>
{/if}

<style>
  main {
    min-height: 100svh;
    min-height: 100dvh;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: end;
    align-items: center;
    background: #080b17;
    isolation: isolate;
    overflow: hidden;
    padding: 0 16px;
  }
  .art {
    position: absolute;
    inset: 0 0 0;
    z-index: -1;
    background:
      linear-gradient(
        to bottom,
        transparent 36%,
        #05091720 45%,
        #080b17da 69%,
        #080b17 96%
      ),
      url('/obsidienne/city.webp') center 24% / cover;
  }
  .art:after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at 50% 70%, #06081493, transparent 38%);
    box-shadow: inset 0 0 45px #04061a6b;
  }
  i {
    position: absolute;
    display: block;
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: #ffe5a0;
    box-shadow: 0 0 8px 2px #ffc054;
    opacity: 0;
    animation: ember 5s infinite linear;
  }
  @keyframes ember {
    0% {
      opacity: 0;
      transform: translate(0, 0);
    }
    30% {
      opacity: 0.9;
    }
    100% {
      opacity: 0;
      transform: translate(32px, -27vh);
    }
  }
  .settings {
    position: absolute;
    right: max(16px, env(safe-area-inset-right));
    top: max(16px, env(safe-area-inset-top));
    border: 1px solid #e4c078a8;
    border-radius: 50%;
    background: #0e1020bd;
    color: var(--gold);
    box-shadow: inset 0 0 0 3px #111428;
  }
  section {
    width: min(100%, 510px);
    margin-top: max(160px, 35svh);
    padding-bottom: max(4svh, env(safe-area-inset-bottom));
    animation: arrive 0.2s ease-out;
  }
  h1 {
    font-size: clamp(4rem, min(21vw, 14svh), 8.8rem);
    line-height: 1;
    letter-spacing: 0.115em;
    padding-left: 0.115em;
    background: linear-gradient(
      #fff8ce 14%,
      #ffeaac 48%,
      #ddb066 67%,
      #ffde91 86%
    );
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 3px 1px #271206) drop-shadow(0 0 18px #080718);
  }
  .subtitle {
    margin: 5px auto clamp(20px, 4svh, 46px);
    font-size: clamp(0.85rem, 3.8vw, 1.14rem);
    letter-spacing: 0.19em;
    text-transform: uppercase;
    text-shadow: 0 2px 6px black;
    color: #ffe4a3;
    white-space: nowrap;
    width: 94%;
  }
  .subtitle span:before,
  .subtitle span:after {
    content: '✦';
    font-size: 0.8em;
    margin: 0 8px;
  }
  .start {
    display: grid;
    margin: auto;
    width: min(95%, 368px);
    gap: 4px;
  }
  .enter {
    position: relative;
    color: #2a1c13;
    gap: 14px;
    font-family: var(--title);
    font-size: 1.12rem;
    font-weight: bold;
    min-height: 60px;
    background:
      linear-gradient(110deg, transparent 28%, #fff5b78c, transparent 66%),
      linear-gradient(#ffedb4, #e3a342);
    clip-path: polygon(
      0 12px,
      12px 0,
      calc(100% - 12px) 0,
      100% 12px,
      100% calc(100% - 12px),
      calc(100% - 12px) 100%,
      12px 100%,
      0 calc(100% - 12px)
    );
    border: 1px solid #ffe4a7;
  }
  .enter:before {
    content: '';
    position: absolute;
    inset: 4px;
    border: 1px solid #925c24a1;
    clip-path: inherit;
  }
  .new {
    color: var(--text);
    font-size: 1.06rem;
    font-weight: bold;
  }
  nav {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin: clamp(18px, 4svh, 44px) auto 0;
    max-width: 385px;
  }
  nav button {
    flex-direction: column;
    gap: 6px;
    color: #ffe8b9;
    letter-spacing: 0.03em;
    position: relative;
  }
  nav button :global(svg) {
    color: var(--gold);
    stroke-width: 1.55;
  }
  nav button + button:before {
    content: '';
    position: absolute;
    left: 0;
    top: 15%;
    bottom: 15%;
    width: 1px;
    background: linear-gradient(transparent, #947548, transparent);
  }
  .saved .subtitle,
  .saved nav {
    margin-block: 12px;
  }
  @media (max-width: 680px) {
    .art {
      bottom: 19%;
      background-position: center top;
      background-image:
        linear-gradient(transparent 46%, #080b1791 69%, #080b17 99%),
        url('/obsidienne/city.webp');
    }
    section {
      padding-bottom: max(6svh, env(safe-area-inset-bottom));
    }
    nav {
      margin-top: 4svh;
    }
  }
  @media (max-height: 520px) and (orientation: landscape) {
    main {
      align-items: end;
    }
    .art {
      right: 25%;
      background-image:
        linear-gradient(90deg, transparent 36%, #080b17 99%),
        url('/obsidienne/city.webp');
    }
    section {
      width: 52%;
      margin: 55px 0 auto;
      padding-bottom: 10px;
    }
    h1 {
      font-size: 9vw;
    }
    .subtitle {
      font-size: 0.73rem;
      margin-bottom: 12px;
    }
    nav {
      margin-top: 12px;
    }
    .settings {
      right: auto;
      left: 12px;
      top: 12px;
    }
  }
</style>
