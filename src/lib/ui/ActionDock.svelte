<script lang="ts">
  import { deities } from '$lib/ui/deities';
  import User from '@lucide/svelte/icons/user';
  import Coins from '@lucide/svelte/icons/coins';
  import Users from '@lucide/svelte/icons/users';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Arrow from '@lucide/svelte/icons/arrow-right';
  import Crown from '@lucide/svelte/icons/crown';
  import type { Screen } from './controller';
  import type { Action } from '../engine';
  import { label, task } from './decisions';
  import { colors } from './setup';
  import { tokens, type projection } from './board';
  import { portrait } from './library';
  let {
    screen,
    piece,
    pick,
    target,
    impact,
    inspect,
    ask,
    submit,
    hand,
    options,
    player,
  }: {
    screen: Screen;
    piece?: string;
    pick: (piece?: string) => void;
    target?: Action;
    impact: ReturnType<typeof projection>;
    inspect: () => void;
    ask: (a: Action) => void;
    submit: (a: Action) => void;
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
      <img class="avatar" src={portrait(p.rune)} alt="" />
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
    {#if !placement}<button class="hand" onclick={hand}
        ><Cards size={18} />{v.hand.length}<small>Main</small></button
      >{/if}
  </div>
  {#if placement}
    <div class="line">
      <div class="tokens line scroll fill">
        {#each tokens(v, actor) as [value, ids] (value)}
          {@const id = ids[0]}
          {@const isP = value === 'P'}
          <button
            class="token"
            aria-label={(isP
              ? 'Patriarche de force ' + p.patriarch
              : 'Prêtre de force ' + value) +
              ', ' +
              ids.length +
              ' disponible(s)'}
            aria-pressed={piece === id}
            disabled={!v.options.some(
              ({ decision: d }) => d.kind === 'preach' && d.piece === id,
            )}
            onclick={() => pick(piece === id ? undefined : id)}
          >
            {#if isP}<Crown size={15} /><span>P{p.patriarch}</span
              >{:else}{value}{/if}
            {#if ids.length > 1}<b>×{ids.length}</b>{/if}
          </button>
        {/each}
      </div>
      <button class="hand" onclick={hand}
        ><Cards size={19} />{v.hand.length}<small>Main</small></button
      >
    </div>
  {:else}<p class="instruction" aria-live="polite">
      {task(v, screen.names)}
    </p>{/if}
  {#if impact}
    <button class="impact between" onclick={inspect} aria-live="polite">
      <span
        ><b>Influence {impact.from} → {impact.to}</b><br />{impact.lead
          ? 'En tête'
          : 'Derrière'}</span
      >
      <span
        >Coût · {impact.paid} Fidèle{impact.tithe
          ? ' · ' + impact.tithe + ' Dîme(s)'
          : ''}<br />Reste · {impact.followers} Fidèle(s)</span
      >
      <Arrow size={16} />
    </button>
  {/if}
  <div class="line">
    {#if stop}<button class="secondary" onclick={() => ask(stop!)}
        >{label(v, stop)}</button
      >{/if}
    {#if placement}
      <button
        class="primary fill"
        disabled={!target}
        onclick={() => target && submit(target)}
        >{target
          ? label(v, target)
          : piece
            ? 'Choisir un lieu'
            : 'Choisir un Prêtre'}{#if target}<Arrow size={18} />{/if}</button
      >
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
  .tokens {
    padding: 3px 0;
    scrollbar-width: thin;
  }
  .token {
    position: relative;
    flex-shrink: 0;
    flex-direction: column;
    gap: 0;
    min-width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 1px solid var(--accent);
    box-shadow:
      inset 0 0 0 3px #1a1926,
      inset 0 0 0 4px #847252;
    background: linear-gradient(145deg, #45405a, #282130);
    color: var(--text);
    font: 700 1.32rem var(--title);
  }
  .token span {
    font: 700 0.88rem var(--body);
  }
  .token[aria-pressed='true'] {
    color: var(--target);
    background: #143334;
    border: 2px solid;
    box-shadow:
      inset 0 0 0 2px #112b31,
      inset 0 0 0 3px var(--target);
    animation: flare 0.18s;
  }
  .token b {
    color: var(--ink);
    background: var(--gold);
    font: 700 0.78rem var(--body);
    padding: 0 3px;
    position: absolute;
    top: -2px;
    right: -2px;
    border-radius: 3px;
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
  .impact {
    font-size: 0.88rem;
    background: #101523;
    border-radius: 6px;
    text-align: left;
    padding: 5px 9px;
  }
  .impact b {
    color: var(--target);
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
  @media (max-width: 370px) {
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
      gap: 6px;
    }
    .tokens {
      gap: 8px;
    }
  }
  @media (min-width: 650px) {
    .dock {
      gap: 12px;
    }
    .tokens {
      justify-content: safe center;
    }
  }
</style>
