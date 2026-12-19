<script lang="ts">
  import type { Action } from '../engine';
  import type { Screen } from './controller';
  import { priority, type Tile } from './board';
  import { label, task } from './decisions';
  import { abilities, effects } from './descriptions';
  import { placeArt, portrait, where } from './library';
  import { deities } from './deities';
  import Card from './Card.svelte';
  import Menu from '@lucide/svelte/icons/menu';

  let {
    screen,
    tile,
    ask,
    submit,
    menu,
    overview,
  }: {
    screen: Screen;
    tile: Tile;
    ask: (action: Action) => void;
    submit: (action: Action) => void;
    menu: () => void;
    overview: () => void;
  } = $props();
  let v = $derived(screen.view);
  let actor = $derived(v.actor!);
  let rune = $derived(v.players[actor].rune);
  let pass = $derived(v.options.find((a) => a.decision.kind === 'pass'));
</script>

<main>
  <header class="line between">
    <div class="eyebrow">Tour {v.turn} · Résolution</div>
    <button onclick={overview}>Plateau</button>
    <button aria-label="Menu" class="icon" onclick={menu}
      ><Menu size={22} /></button
    >
  </header>
  <div class="scroll">
    <figure>
      <img src={placeArt(tile.at, screen.theme)} alt="" />
      <figcaption>
        <h1>{tile.at} · {where(tile.at)}</h1>
        {effects['L' + tile.at]}
      </figcaption>
    </figure>
    <div class="line wrap forces">
      <strong>Influence</strong>
      {#each tile.people as p (p.seat)}
        <span style:color={p.tone}>{p.symbol} {p.name} · {p.influence}</span>
      {/each}
    </div>
    <small>{priority(v, screen.names)}</small>
    <div class="line prompt">
      <img class="avatar" src={portrait(rune)} alt="" />
      <div>
        <strong>{screen.names[actor]} · {deities[rune]}</strong>
        <h2>{pass ? 'Voulez-vous intervenir ?' : task(v, screen.names)}</h2>
      </div>
    </div>
    {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
    <div class="choices">
      {#each v.options as action (action)}
        {@const d = action.decision}
        {#if d.kind === 'play'}
          <div class="choice">
            <Card id={d.card} />
            <button class="primary full" onclick={() => ask(action)}
              >{label(v, action)}</button
            >
          </div>
        {:else if d.kind === 'ability'}
          {@const ability = abilities[d.id]}
          <div class="choice">
            <div class="power">
              <small>Pouvoir de {deities[rune]}</small>
              <h3>{ability.name}</h3>
              <strong>{ability.cost}</strong>
              <p>{ability.text}</p>
            </div>
            <button class="primary full" onclick={() => ask(action)}
              >Utiliser · {ability.name}</button
            >
          </div>
        {:else if d.kind !== 'pass'}
          <button
            class={[d.kind === 'takeEffect' ? 'primary' : 'secondary', 'full']}
            onclick={() => ask(action)}>{label(v, action)}</button
          >
        {/if}
      {/each}
    </div>
  </div>
  {#if pass}
    {@const skip = pass}
    <button class="secondary full" onclick={() => submit(skip)}
      >Passer mon tour sur ce lieu</button
    >
  {/if}
</main>

<style>
  main {
    max-width: 780px;
    height: 100dvh;
    margin: auto;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: 10px;
    padding: max(6px, env(safe-area-inset-top)) 14px
      max(12px, env(safe-area-inset-bottom));
  }
  header .eyebrow {
    flex: 1;
  }
  figure {
    position: relative;
    margin: 0;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid var(--border);
  }
  figure img {
    display: block;
    width: 100%;
    height: clamp(115px, 21dvh, 200px);
    object-fit: cover;
  }
  figcaption {
    position: absolute;
    inset: auto 0 0;
    padding: 28px 14px 12px;
    color: #fff7e2;
    background: linear-gradient(transparent, #090c16db 35%, #090c16);
  }
  h1 {
    font-size: 1.45rem;
    color: inherit;
  }
  .forces {
    gap: 6px 16px;
    margin: 12px 0 4px;
    overflow-wrap: anywhere;
  }
  .forces span {
    font-weight: bold;
  }
  .prompt {
    margin: 14px 0;
    overflow-wrap: anywhere;
  }
  .prompt strong,
  .power strong {
    color: var(--accent);
  }
  h2 {
    font-size: 1.18rem;
  }
  .choices {
    display: grid;
    gap: 14px;
    padding: 2px 3px 14px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 285px), 1fr));
  }
  .choice {
    display: flex;
    flex-direction: column;
    gap: 8px;
    justify-content: space-between;
  }
  .power {
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    flex: 1;
  }
  .power h3,
  .power p {
    margin-top: 8px;
  }
  .power h3 {
    margin-bottom: 6px;
  }
  .primary {
    padding: 8px;
    overflow-wrap: anywhere;
  }
</style>
