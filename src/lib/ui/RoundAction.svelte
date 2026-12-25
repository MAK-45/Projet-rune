<script lang="ts">
  import PlayedCard from './PlayedCard.svelte';
  import CostBenefit from './CostBenefit.svelte';
  import { deities } from './deities';
  import { abilities } from './descriptions';
  import { colors } from './setup';
  import { cardInfo, portrait } from './library';
  import type { Screen } from './controller';
  import type { RoundStep } from './resolution';
  let {
    screen,
    theme,
    seat,
    decision,
  }: {
    screen: Screen;
    theme: Screen['theme'];
    seat: number;
    decision: RoundStep;
  } = $props();
  let actor = $derived(screen.view.players[seat]);
  let card = $derived(decision.card ? cardInfo(decision.card) : undefined);
</script>

<div class="intervention">
  <div class="line">
    <img
      class="thumb"
      class:god={!!decision.power}
      alt=""
      src={card?.art ?? portrait(actor.rune, theme)}
    />
    <div class="fill">
      <b style:color={colors[actor.color].tone}>{screen.names[seat]}</b>
      <small
        >{card
          ? 'Carte ' + card.kind
          : deities[actor.rune] + ' · Pouvoir divin'}</small
      >
      <strong>{card?.title ?? abilities[decision.power!].name}</strong>
    </div>
  </div>
  <CostBenefit
    id={decision.card ?? decision.power!}
    impact={{
      seat,
      changes: decision.changes,
      variant: decision.notes[0]?.play?.variant,
    }}
  />
  {#if card}
    <p>{card.text}</p>
    {#if decision.notes[0]?.play?.target}<strong
        >Cible · {decision.notes[0].play.target}</strong
      >{/if}
  {:else}
    {#each decision.notes as note, i (i)}
      {#if note.play}<PlayedCard play={note.play} seat={note.seat} />{/if}
    {/each}
  {/if}
</div>

<style>
  .intervention {
    display: grid;
    gap: 7px;
    margin: 10px 0;
  }
  .intervention small {
    display: block;
    color: var(--muted);
  }
  .thumb.god {
    width: 48px;
    border-radius: 50%;
  }
  .thumb {
    display: block;
    width: 60px;
    height: 48px;
    object-fit: cover;
    border-radius: 6px;
    border: 1px solid var(--line);
  }
</style>
