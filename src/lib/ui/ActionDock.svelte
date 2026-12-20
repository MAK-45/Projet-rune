<script lang="ts">
  import Reserve from './Reserve.svelte';
  import { deities } from '$lib/ui/deities';
  import User from '@lucide/svelte/icons/user';
  import Coins from '@lucide/svelte/icons/coins';
  import Users from '@lucide/svelte/icons/users';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Arrow from '@lucide/svelte/icons/arrow-right';
  import type { Screen } from './controller';
  import type { Action } from '../engine';
  import { label, task } from './decisions';
  import { colors } from './setup';
  import { readyCount } from './board';
  import { portrait } from './library';
  let {
    screen,
    target,
    ask,

    hand,
    options,
    player,
  }: {
    screen: Screen;
    target?: Action;
    ask: (a: Action) => void;

    hand: () => void;
    options: () => void;
    player: () => void;
  } = $props();
  let v = $derived(screen.view),
    actor = $derived(v.actor!),
    p = $derived(v.players[actor]),
    color = $derived(colors[p.color]);
  let stop = $derived(
    v.options.find(({ decision: d }) =>
      [
        'pray',
        'pass',
        'declineEffect',
        'endTrade',
        'skipPrayer',
        'declineCelebration',
        'finishSelection',
      ].includes(d.kind),
    ),
  );
  let choices = $derived(v.options.filter((a) => a !== stop));
  let placement = $derived(v.window === 'intention');
  let action = $derived(
    target ?? (choices.length === 1 ? choices[0] : undefined),
  );
  let group = $derived(
    v.window === 'trade'
      ? 'Commerce'
      : v.window === 'round'
        ? 'Jouer'
        : v.window === 'prayer'
          ? 'Bénéfices'
          : v.window === 'celebration'
            ? 'Récompenses'
            : 'Choisir',
  );
</script>

<div class="dock" style:--tone={color.tone}>
  <div class="line between">
    <button class="who fill" onclick={player}>
      <img class="avatar" src={portrait(p.rune, screen.theme)} alt="" />
      <span class="fill"
        ><strong class="ellipsis">{screen.names[actor]}</strong><small
          class="ellipsis">{deities[p.rune]} · {p.power} PD</small
        ></span
      >
    </button>
    <div class="stat">
      <strong><User size={16} /> {p.followers}</strong>Fidèles
    </div>
    <div class="stat"><strong><Coins size={16} /> {p.coins}</strong>Pièces</div>
    <div class="stat">
      <strong><Users size={16} /> {p.crowds}</strong>Foules
    </div>
    <div class="stat"><strong>{readyCount(v, actor)}</strong>Prêtres</div>
    <button class="hand" onclick={hand}
      ><Cards size={18} />{v.hand.length}<small>Main</small></button
    >
  </div>
  <Reserve {screen} seat={actor} size={29} label={false} />
  {#if !placement}<p class="instruction" aria-live="polite">
      {task(v, screen.names)}
    </p>{/if}
  <div class="line">
    {#if stop}<button class="secondary" onclick={() => ask(stop!)}
        >{label(v, stop)}</button
      >{/if}
    {#if placement}
      <span class="fill aqua">Touchez un lieu pour choisir un Prêtre.</span>
    {:else if action}
      <button class="primary fill" onclick={() => ask(action!)}
        >{label(v, action)}</button
      >
    {:else}<button class="primary fill" onclick={options}
        >{group} · {choices.length} <Arrow size={17} /></button
      >{/if}
  </div>
  {#if !placement && target && choices.length > 1}<button
      class="gold full"
      onclick={options}>Tous les choix</button
    >{/if}
</div>

<style>
  .dock {
    display: grid;
    gap: 7px;
    min-width: 0;
  }
  .line {
    gap: clamp(4px, 1vw, 12px);
  }
  .who {
    justify-content: start;
    text-align: left;
  }
  .who strong,
  .who small {
    display: block;
  }
  .who strong {
    color: var(--tone);
    font-size: 1.04rem;
  }
  .who .avatar {
    width: 37px;
    height: 37px;
  }
  .stat {
    display: grid;
    gap: 2px;
    text-align: center;
    color: var(--muted);
    font-size: 0.77rem;
  }
  .stat strong {
    font-size: 1.05rem;
    color: var(--text);
    white-space: nowrap;
  }
  .stat :global(svg) {
    color: var(--gold);
  }
  .hand {
    display: grid;
    grid-template-columns: auto auto;
    gap: 1px 5px;
    color: var(--gold);
    align-content: center;
    border-left: 1px solid var(--line);
    padding-left: 9px;
  }
  .hand small {
    grid-column: span 2;
  }
  .instruction {
    border-top: 1px solid var(--line);
    padding: 8px 0;
  }
  .primary,
  .secondary {
    padding-inline: 10px;
    overflow-wrap: anywhere;
  }
  .secondary {
    max-width: 45%;
  }
  @media (max-width: 470px) {
    .who .avatar {
      display: none;
    }
    .stat {
      font-size: 0.72rem;
    }
    .who small {
      font-size: 0.75rem;
    }
    .line {
      gap: 4px;
    }
  }
</style>
