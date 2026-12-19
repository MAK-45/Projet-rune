<script lang="ts">
  import { resolve } from '$app/paths';
  import Feather from '@lucide/svelte/icons/feather';
  import Compass from '@lucide/svelte/icons/compass';
  import Book from '@lucide/svelte/icons/book-open';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Palette from '@lucide/svelte/icons/palette';
  let {
    resume,
    warning,
    open,
  }: {
    resume: string;
    warning: string;
    open: (name: 'rules' | 'atlas' | 'cards' | 'settings') => void;
  } = $props();
</script>

<main class="cover">
  <div class="frontispiece">
    <div class="plate">
      <div class="lily">✦</div>
      <h1>CULTE</h1>
      <div class="subtitle">Registre de la cité</div>
    </div>
  </div>
  <div class="binding">
    <div class="paper">
      <div class="emblem"><Feather size={32} /></div>
      {#if warning}<p class="warning">{warning}</p>{/if}
      {#if resume}<a class="begin" href={resolve('/game')}>{resume}</a>{/if}
      <a class={resume ? 'new' : 'begin'} href={resolve('/setup')}
        >Nouvelle partie</a
      >
      <nav aria-label="Découvrir le jeu">
        <button onclick={() => open('rules')}><Book size={23} />Règles</button>
        <button onclick={() => open('atlas')}><Compass size={23} />Lieux</button
        >
        <button onclick={() => open('cards')}><Cards size={23} />Cartes</button>
        <button onclick={() => open('settings')}
          ><Palette size={23} />Apparence</button
        >
      </nav>
    </div>
  </div>
</main>

<style>
  .cover {
    --sea: #0d3838;
    --foil: #efd094;
    display: grid;
    min-height: 100dvh;
    background: var(--sea);
    grid-template-rows: minmax(320px, 1fr) auto;
    isolation: isolate;
  }
  .frontispiece {
    background:
      linear-gradient(#1b1d160d 65%, #0d383899),
      var(--atlas) center 52% / cover;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    box-shadow:
      inset 0 0 0 6px var(--sea),
      inset 0 0 0 8px var(--foil),
      inset 0 0 40px #27190695;
  }
  .plate {
    padding: max(24px, env(safe-area-inset-top)) 24px 26px;
    background: var(--sea);
    color: var(--foil);
    text-align: center;
    box-shadow: 0 10px 24px #29160256;
    position: relative;
    border-radius: 0 0 48% 48%/0 0 28px 28px;
    animation: arrive 0.2s;
  }
  .plate:after {
    content: '';
    position: absolute;
    inset: 0 6px 6px;
    border: 3px double var(--foil);
    border-top: 0;
    border-radius: inherit;
  }
  .lily {
    font-size: 1.55rem;
    line-height: 1;
  }
  h1 {
    font-size: clamp(3.35rem, 15vw, 6rem);
    letter-spacing: 0.085em;
    text-indent: 0.085em;
    color: #fff4d8;
    line-height: 1.05;
  }
  .subtitle {
    font-size: clamp(0.75rem, 3.2vw, 1.08rem);
    text-transform: uppercase;
    letter-spacing: 0.175em;
    font-weight: 700;
    margin: 5px auto;
  }
  .binding {
    padding: 0 10px max(12px, env(safe-area-inset-bottom));
    border-top: 4px double var(--foil);
  }
  .paper {
    margin: -16px auto 0;
    max-width: 510px;
    display: grid;
    position: relative;
    justify-items: center;
    gap: 7px;
    padding: 0 14px 14px;
    background: var(--paper);
    border: 6px double #957444;
    box-shadow: 0 3px 14px #29160260;
  }
  .emblem {
    display: grid;
    place-items: center;
    margin: -34px 0 3px;
    width: 62px;
    height: 62px;
    background: radial-gradient(#b43520, #7d2014);
    border: 5px double #ffd992;
    color: #ffe7b0;
    border-radius: 50%;
    box-shadow:
      0 3px 0 #631510,
      0 6px 12px #44241166;
    transform: rotate(-12deg);
  }
  a {
    width: 100%;
    font: 700 1.08rem var(--title);
  }
  .begin {
    color: var(--ink);
    background: var(--sea);
    border: 5px double var(--foil);
    min-height: 58px;
    font-size: 1.28rem;
  }
  .new {
    color: var(--accent);
  }
  nav {
    border-top: 1px solid var(--border);
    width: 100%;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding-top: 8px;
    margin-top: 3px;
  }
  button {
    flex-direction: column;
    gap: 5px;
    color: var(--accent);
    font-weight: bold;
    font-size: clamp(0.8rem, 3.6vw, 1rem);
  }
  button + button {
    border-left: 1px solid var(--line);
  }
  @media (min-width: 850px) {
    .cover {
      grid-template-columns: minmax(0, 1.5fr) minmax(400px, 1fr);
      grid-template-rows: auto;
      padding: 2vw;
      background: linear-gradient(115deg, #0c2527, var(--sea));
    }
    .binding {
      display: grid;
      align-content: center;
      border: 4px double var(--foil);
      padding: 48px 24px;
      background: repeating-linear-gradient(
        45deg,
        #09312f,
        #09312f 6px,
        #113835 6px,
        #113835 7px
      );
    }
    .paper {
      margin: 0;
      width: 100%;
      padding: 0 20px 24px;
      gap: 16px;
    }
    .plate {
      padding-inline: 48px;
    }
  }
</style>
