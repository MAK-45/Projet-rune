<script lang="ts">
  import type { Snippet } from 'svelte';
  import Arrow from '@lucide/svelte/icons/arrow-right';
  import Check from '@lucide/svelte/icons/check';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import type { Action } from '../engine';
  import type { Screen } from './controller';
  import { placementChoices, placementWarning, type Tile } from './board';
  import { where } from './library';
  import Priest from './Priest.svelte';
  import Sheet from './Sheet.svelte';

  let {
    screen,
    tile,
    identity,
    submit,
    close,
  }: {
    screen: Screen;
    tile: Tile;
    identity: Snippet;
    submit: (action: Action) => void;
    close: () => void;
  } = $props();

  let v = $derived(screen.view);
  let player = $derived(v.players[v.actor!]);
  let choices = $derived(placementChoices(v, tile.at));
  let selected = $state<string>();
  let pick = $derived(choices.find((c) => c.piece === selected) ?? choices[0]);
  let confirming = $state(false);

  function place() {
    if (pick.impact.paid) confirming = true;
    else submit(pick.action);
  }
</script>

<div class="line player">
  {@render identity()}
  {#if tile.placement && pick}
    {@const { rank, followers } = tile.placement}
    <div class="price">
      <b class={{ paid: !!pick.impact.paid }}
        >{rank}{rank === 1 ? 'ʳᵉ' : 'ᵉ'} pose · {pick.impact.paid
          ? '−' + pick.impact.paid + ' Fidèle'
          : 'gratuite'}</b
      >
      <small
        >{followers}{pick.impact.paid ? ' → ' + pick.impact.followers : ''} Fidèle{pick
          .impact.followers > 1
          ? 's'
          : ''}</small
      >
    </div>
  {/if}
</div>
<div class="choice">
  {#if pick}
    {@const { impact } = pick}
    <h3 class="eyebrow">Choisissez un prêtre</h3>
    <div class="options" role="group" aria-label="Prêtres disponibles">
      {#each choices as c (c.piece)}
        <button
          class="token"
          aria-pressed={pick.piece === c.piece}
          aria-label={(c.chief ? 'Patriarche ' : 'Prêtre ') +
            c.impact.force +
            ' · Influence ' +
            c.impact.from +
            ' → ' +
            c.impact.to}
          onclick={() => (selected = c.piece)}
        >
          <Priest
            rune={player.rune}
            color={player.color}
            chief={c.chief}
            value={c.impact.force}
          />
          {c.chief ? 'Patriarche' : 'Prêtre'}
          {#if pick.piece === c.piece}
            <span class="check"><Check size={14} strokeWidth={3} /></span>
          {/if}
        </button>
      {/each}
    </div>
    <div class="line between bottom">
      <div class="forecast" aria-live="polite">
        {#if screen.theme.layout === 'balance'}Après la pose{:else}Influence{/if}
        <strong>{impact.from} → {impact.to}</strong>
        <small class={['line', { lead: impact.lead }]}>
          {#if impact.lead}<TrendingUp size={15} />{/if}
          {impact.lead ? 'En tête' : 'Derrière'}{impact.tied ? ' aux PD' : ''}
        </small>
        {#if impact.tithe}<small class="tithe"
            >Dîme · −{impact.tithe} pièce{impact.tithe > 1 ? 's' : ''}</small
          >{/if}
      </div>
      <button class="primary" onclick={place}
        >Poser {#if impact.paid}<span>−{impact.paid} Fidèle</span>{/if}<Arrow
          size={17}
        /></button
      >
    </div>
    {#if confirming}
      <Sheet compact title="Pose payante" close={() => (confirming = false)}>
        <div class="stack">
          <div class="line">
            <Priest
              rune={player.rune}
              color={player.color}
              chief={pick.chief}
              value={impact.force}
            />
            <div class="fill">
              <strong
                >{where(tile.at)} · {pick.chief
                  ? 'Patriarche'
                  : 'Prêtre ' + impact.force}</strong
              >
              <small>Influence {impact.from} → {impact.to}</small>
            </div>
          </div>
          <div role="alert">
            Cette pose coûte <b class="gold">{impact.paid} Fidèle</b>. Il vous
            en restera <b>{impact.followers}</b>.
            {#if impact.tithe}<small
                >Dîme · −{impact.tithe} pièce{impact.tithe > 1
                  ? 's'
                  : ''}</small
              >{/if}
          </div>
          <div class="line">
            <button class="secondary fill" onclick={() => (confirming = false)}
              >Annuler</button
            >
            <button class="primary fill" onclick={() => submit(pick.action)}
              >Confirmer</button
            >
          </div>
        </div>
      </Sheet>
    {/if}
  {:else}
    <p>{placementWarning(tile)}</p>
    <button class="secondary full" onclick={close}>Choisir un autre lieu</button
    >
  {/if}
</div>

<style>
  .player {
    padding: 10px 13px;
    gap: 11px;
    background: linear-gradient(
      100deg,
      color-mix(in srgb, var(--tone) 9%, #17181e),
      var(--surface) 82%
    );
    border-top: 1px solid #69553e;
  }
  .price {
    text-align: right;
    font-size: 0.81rem;
    color: #89e1ba;
  }
  .price small,
  .stack small,
  .tithe {
    display: block;
    margin-top: 3px;
    font-size: 0.78rem;
  }
  .paid,
  .tithe {
    color: var(--target);
  }
  .choice {
    padding: 4px 12px 12px;
  }
  .choice p {
    margin: 6px 0 12px;
    color: var(--target);
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 8px;
    font: bold 0.7rem var(--body);
    letter-spacing: 0.09em;
    margin-bottom: 10px;
  }
  .eyebrow:after {
    content: '';
    flex: 1;
    border-bottom: 1px solid #67563e;
  }
  .options {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 7px;
  }
  .token {
    position: relative;
    flex-direction: column;
    min-width: 0;
    gap: 7px;
    min-height: 84px;
    --disc: 42px;
    padding: 12px 0 6px;
    border: 1px solid #575460;
    border-radius: 10px;
    background: linear-gradient(145deg, #292a33, #21222a);
    font-size: 0.76rem;
  }
  .token[aria-pressed='true'] {
    border-color: var(--target);
    background: linear-gradient(125deg, #51422c, #29252a);
    color: var(--target);
    box-shadow: inset 0 0 0 0.5px var(--target);
  }
  .check {
    display: grid;
    place-items: center;
    position: absolute;
    top: -5px;
    right: -3px;
    background: var(--target);
    color: var(--ink);
    border-radius: 50%;
    width: 18px;
    height: 18px;
  }
  .bottom {
    margin-top: 12px;
  }
  .bottom button {
    min-width: 114px;
  }
  .bottom button span {
    font: bold 0.75rem var(--body);
  }
  .forecast {
    font-size: 0.84rem;
  }
  .forecast strong {
    font-size: 1.07rem;
    white-space: nowrap;
    color: var(--target);
    margin-left: 3px;
  }
  .forecast small {
    font-size: 0.77rem;
    gap: 4px;
  }
  .lead {
    color: #89e1ba;
  }
  @media (max-width: 365px) {
    .player {
      padding: 8px 9px;
      gap: 8px;
    }
    .price,
    .price small {
      font-size: 0.7rem;
    }
    .choice {
      padding: 3px 8px 9px;
    }
    .options {
      gap: 5px;
    }
    .token {
      font-size: 0.7rem;
      --disc: 36px;
      min-height: 74px;
    }
    .bottom button {
      min-width: 101px;
      gap: 5px;
      padding-inline: 9px;
    }
    .forecast {
      font-size: 0.76rem;
    }
    .forecast strong {
      font-size: 0.95rem;
    }
  }
</style>
