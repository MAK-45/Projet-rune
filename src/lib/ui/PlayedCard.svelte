<script lang="ts">
  import Moon from '@lucide/svelte/icons/moon';
  import { cardInfo } from './library';
  import type { PublicPlay } from './storage';
  import type { Change } from './balances';
  import CostBenefit from './CostBenefit.svelte';

  let {
    play,
    seat,
    changes = [],
  }: {
    play: PublicPlay;
    seat: number;
    changes?: Change[];
  } = $props();
  let card = $derived(cardInfo(play.id));
</script>

<div class="played">
  <div class="line">
    <img alt="" src={card.art} />
    <div class="fill">
      <small
        >Carte {card.kind}
        {#if card.sealed}
          · <Moon size={13} /> Sceau noir{/if}
      </small>
      <h3>{card.title}</h3>
    </div>
  </div>
  <CostBenefit id={play.id} impact={{ seat, changes, variant: play.variant }} />
  <p>{card.text}</p>
  {#if play.target}<strong>Cible · {play.target}</strong>{/if}
</div>

<style>
  .played {
    display: grid;
    gap: 9px;
    border: 1px solid var(--line);
    background: var(--base);
    padding: 11px;
    border-radius: 11px;
    text-align: left;
    font: 0.94rem/1.35 var(--body);
    color: var(--text);
  }
  img {
    width: 26%;
    max-width: 100px;
    aspect-ratio: 1.28;
    object-fit: cover;
    border-radius: 6px;
  }
  .line {
    gap: 12px;
  }
  small {
    color: var(--accent);
    font-weight: bold;
    font-size: 0.81rem;
  }
  h3 {
    margin-top: 3px;
    font-size: 1.3rem;
  }
  strong {
    font-size: 0.87rem;
    color: var(--accent);
  }
</style>
