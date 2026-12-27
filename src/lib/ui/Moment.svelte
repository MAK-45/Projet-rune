<script lang="ts">
  import { base } from '$app/paths';
  import Crown from '@lucide/svelte/icons/crown';
  import { colors } from './setup';
  import { placeArt, cardInfo } from './library';
  import type { Cue } from './storage';
  import type { Theme } from './themes/schema';
  let { cue, skip, theme }: { cue: Cue; skip: () => void; theme?: Theme } =
    $props();
  let art = $derived(
    cue.card ? cardInfo(cue.card).art : placeArt(cue.at ?? 15, theme),
  );
</script>

<div class="veil" aria-live="polite">
  <div
    class="flash"
    style:background-image={'linear-gradient(transparent 15%,#090b18f2 95%),url(' +
      art +
      ')'}
  >
    <div
      class={['seal', cue.kind]}
      style:--tone={cue.color ? colors[cue.color].tone : 'var(--gold)'}
    >
      {#if cue.kind === 'pose'}{cue.token}
      {:else if cue.kind === 'score'}<Crown size={38} />
      {:else}<img src={base + '/rune.svg'} alt="" />{/if}
    </div>
    {#each [0, 45, 90, 135, 180, 225, 270, 315] as angle (angle)}
      <i style:--angle={angle + 'deg'}></i>
    {/each}
    <strong>{cue.title}</strong>
    {#if cue.gain}<span>{cue.gain}</span>{/if}
    <button onclick={skip}>Passer l’animation</button>
  </div>
</div>

<style>
  button {
    color: var(--gold);
    font-size: 0.9rem;
  }
  .veil {
    position: fixed;
    inset: 0;
    z-index: 15;
    display: grid;
    place-items: center;
    background: #050714bb;
    animation: arrive 0.13s;
  }
  .flash {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 8px;
    text-align: center;
    border-radius: 12px;
    border: 1px solid var(--accent);
    background-size: cover;
    background-position: center;
    padding: 36px 12px 20px;
    width: min(90vw, 390px);
    box-shadow: 0 0 54px #f5c45a4d;
    animation: flare 0.2s;
  }
  .seal {
    width: 74px;
    height: 74px;
    display: grid;
    place-items: center;
    border: 2px solid;
    border-radius: 50%;
    color: var(--tone);
    font: 700 2.2rem var(--title);
    background: #121320df;
    animation: stamp 0.2s ease-out;
    box-shadow:
      0 0 24px #ffd17e,
      inset 0 0 0 5px #212334;
  }
  img {
    width: 38px;
  }
  strong {
    font-size: 1.12rem;
    text-shadow: 0 2px 4px black;
  }
  i {
    position: absolute;
    top: 73px;
    height: 4px;
    width: 4px;
    background: var(--gold);
    box-shadow: 0 0 10px 3px var(--accent);
    border-radius: 50%;
    animation: spark 0.19s 0.15s both ease-out;
  }
  @keyframes stamp {
    from {
      transform: translateY(-46px) scale(1.7) rotate(-18deg);
      opacity: 0.2;
    }
    to {
      transform: translateY(0);
    }
  }
  @keyframes spark {
    from {
      transform: rotate(var(--angle)) translateY(36px);
    }
    to {
      opacity: 0;
      transform: rotate(var(--angle)) translateY(98px);
    }
  }

  .seal.score {
    animation: rise 0.2s ease-out;
  }
  .seal.effect {
    animation: turn 0.2s ease-out;
  }
  .seal.card {
    border-radius: 8px;
    animation: draw 0.2s ease-out;
  }
  .flash span {
    animation: rise 0.18s 0.14s both;
    color: var(--target);
    text-shadow: 0 1px 5px #000;
  }
  @keyframes turn {
    from {
      transform: rotate(-70deg) scale(0.5);
    }
  }
  @keyframes rise {
    from {
      transform: translateY(16px);
      opacity: 0;
    }
  }
  @keyframes draw {
    from {
      transform: perspective(300px) rotateY(-80deg);
    }
  }
</style>
