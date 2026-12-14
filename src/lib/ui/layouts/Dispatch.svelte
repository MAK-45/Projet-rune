<script lang="ts">
  import Atlas from './Atlas.svelte';
  import { board } from '../board';
  import { cardInfo } from '../library';
  import type { Screen } from '../controller';
  import type { Cue } from '../storage';
  let { screen, cue, skip }: { screen: Screen; cue: Cue; skip: () => void } =
    $props();
  let tiles = $derived(board(screen.view, screen.names, screen.visited));
</script>

<div class="dispatch">
  <div class="illustration" inert>
    <Atlas {screen} {tiles} {cue} overview />
    {#if cue.card}<img src={cardInfo(cue.card).art} alt="" />{/if}
  </div>
  <div class="dispatchNote" aria-live="polite">
    <div class="eyebrow divider">
      {cue.kind === 'pose'
        ? 'Pose'
        : cue.kind === 'score'
          ? 'Décompte'
          : cue.kind === 'card'
            ? 'Carte'
            : 'Effet du lieu'}
    </div>
    <h2>{cue.title}</h2>
    {#if cue.gain}<b class="aqua">{cue.gain}</b>{/if}
    <button class="gold" onclick={skip}>Passer l’animation</button>
  </div>
</div>

<style>
  .dispatch {
    min-height: 100dvh;
    background: #113836;
    display: grid;
    align-content: center;
    justify-items: center;
  }
  .illustration,
  .dispatchNote {
    position: relative;
    width: min(100%, 58dvh, 680px);
  }
  .illustration img {
    position: absolute;
    width: 60%;
    height: 62%;
    top: 19%;
    left: 20%;
    object-fit: cover;
    border: 8px double #fff4d2;
    box-shadow: 0 10px 40px #1f120a;
    animation: draw 0.2s ease-out;
  }
  .dispatchNote {
    padding: 12px 14px 0;
    background: var(--paper);
    text-align: center;
    border-block: 5px double var(--border);
    animation: arrive 0.16s;
  }
  h2 {
    font-size: 1.13rem;
    margin-top: 8px;
  }
  button {
    display: flex;
    margin: auto;
  }
  @keyframes draw {
    from {
      transform: translateY(25%) rotate(-12deg);
      opacity: 0;
    }
  }
</style>
