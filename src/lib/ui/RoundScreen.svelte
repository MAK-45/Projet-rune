<script lang="ts">
  import type { Action } from '../engine';
  import type { Screen } from './controller';
  import type { Tile } from './board';
  import { label, task } from './decisions';
  import { abilities } from './descriptions';
  import { cardInfo, portrait } from './library';
  import { deities } from './deities';
  import { colors } from './setup';
  import Contest from './Contest.svelte';
  import Menu from '@lucide/svelte/icons/menu';
  import History from '@lucide/svelte/icons/history';
  import Chevron from '@lucide/svelte/icons/chevron-right';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import User from '@lucide/svelte/icons/user-round';
  import Coins from '@lucide/svelte/icons/coins';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  let {
    screen,
    tile,
    ask,
    submit,
    menu,
    overview,
    log,
    hand,
  }: {
    screen: Screen;
    tile: Tile;
    ask: (a: Action) => void;
    submit: (a: Action) => void;
    menu: () => void;
    overview: () => void;
    log: () => void;
    hand: () => void;
  } = $props();
  let v = $derived(screen.view);
  let actor = $derived(v.actor!);
  let player = $derived(v.players[actor]);
  let pass = $derived(v.options.find((a) => a.decision.kind === 'pass'));
</script>

<main>
  <header class="line">
    <div class="eyebrow fill">Tour {v.turn} · Résolution</div>
    <button onclick={overview}>Plateau</button>
    <button aria-label="Journal public" class="icon" onclick={log}
      ><History size={21} /></button
    >
    <button aria-label="Menu" class="icon" onclick={menu}
      ><Menu size={22} /></button
    >
  </header>
  <div class="stage scroll">
    <div class="location"><Contest {screen} {tile} /></div>
    <section>
      <div class="prompt line" style:--tone={colors[player.color].tone}>
        <img class="avatar" src={portrait(player.rune, screen.theme)} alt="" />
        <div class="fill">
          <strong>{screen.names[actor]} · {deities[player.rune]}</strong>
          <h2>{pass ? 'Voulez-vous intervenir ?' : task(v, screen.names)}</h2>
        </div>
      </div>
      {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
      <div class="choices">
        {#each v.options as action (action)}
          {@const d = action.decision}
          {#if d.kind === 'play' || d.kind === 'ability'}
            <button class="choice" onclick={() => ask(action)}>
              {#if d.kind === 'play'}
                {@const card = cardInfo(d.card)}
                <img src={card.art} alt="" />
                <span class="fill">
                  <small>{card.kind}{card.sealed ? ' · Sceau noir' : ''}</small>
                  <strong>{label(v, action)}</strong>
                  {card.text}
                </span>
              {:else if d.kind === 'ability'}
                {@const ability = abilities[d.id]}
                <span class="spark"><Sparkles size={24} /></span>
                <span class="fill">
                  <small>Pouvoir · {ability.cost}</small>
                  <strong>Utiliser · {ability.name}</strong>
                  {ability.text}
                </span>
              {/if}
              <Chevron size={18} />
            </button>
          {:else if d.kind !== 'pass'}
            <button
              class={[
                d.kind === 'takeEffect' ? 'primary' : 'secondary',
                'full',
              ]}
              onclick={() => ask(action)}>{label(v, action)}</button
            >
          {/if}
        {/each}
      </div>
    </section>
  </div>
  <footer>
    <div class="line resources">
      <span title="Fidèles"><User size={17} /> {player.followers}</span>
      <span title="Pièces"><Coins size={17} /> {player.coins}</span>
      <button onclick={hand}
        ><Cards size={17} /> Ma main · {v.hand.length}</button
      >
    </div>
    {#if pass}
      {@const skip = pass}
      <button class="secondary" onclick={() => submit(skip)}
        >Passer mon tour sur ce lieu</button
      >
    {/if}
  </footer>
</main>

<style>
  main {
    height: 100dvh;
    max-width: 1100px;
    margin: auto;
    padding: max(5px, env(safe-area-inset-top)) 16px
      max(10px, env(safe-area-inset-bottom));
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: 10px;
  }
  header {
    border-bottom: 1px solid var(--line);
  }
  .stage {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(16px, 3vw, 40px);
    align-items: start;
    align-content: start;
    padding: clamp(4px, 4dvh, 42px) 2px 12px;
  }
  section,
  .location {
    min-width: 0;
  }
  .prompt {
    margin: 6px 0 16px;
    gap: 13px;
    overflow-wrap: anywhere;
  }
  .prompt strong {
    color: var(--tone);
  }
  h2 {
    font-size: 1.3rem;
    margin-top: 5px;
  }
  .choices {
    display: grid;
    gap: 10px;
  }
  .choice {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 13px 12px;
    gap: 12px;
    line-height: 1.35;
    overflow-wrap: anywhere;
    text-align: left;
    font-size: 0.95rem;
  }
  .choice strong {
    font: bold 1.08rem var(--title);
    display: block;
    margin: 4px 0;
    color: var(--target);
  }
  .choice:hover {
    border-color: var(--target);
  }
  .choice img,
  .spark {
    width: 56px;
    height: 66px;
    object-fit: cover;
    border-radius: 6px;
  }
  .spark {
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--accent) 10%, transparent);
  }
  .choice :global(svg),
  .choice small,
  .resources :global(svg) {
    color: var(--gold);
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .resources {
    gap: 18px;
  }
  .resources button {
    color: var(--gold);
  }
  .secondary {
    max-width: 510px;
    flex: 1;
    width: 100%;
  }
  @media (max-width: 760px) {
    .stage {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      padding-top: 0;
    }
    main {
      padding-inline: 12px;
      gap: 6px;
    }
    header {
      gap: 2px;
    }
    .choice {
      padding: 11px;
      gap: 9px;
    }
    .choice img,
    .spark {
      width: 42px;
      height: 52px;
    }
    .prompt {
      margin-top: 0;
    }
    h2 {
      font-size: 1.17rem;
    }
    footer {
      display: grid;
      justify-content: stretch;
      justify-items: center;
      gap: 2px;
      padding: 0;
    }
    .resources {
      justify-content: center;
    }
    .location {
      display: contents;
    }
    .location :global(.previous) {
      order: 1;
    }
  }
</style>
