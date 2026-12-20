<script lang="ts">
  import type { Action } from '../engine';
  import type { Screen } from './controller';
  import { choiceLabel, detail, label, optionCard, task } from './decisions';
  import { abilities, effects } from './descriptions';
  import { placeArt } from './library';
  import Card from './Card.svelte';
  let { screen, ask }: { screen: Screen; ask: (a: Action) => void } = $props();
  let v = $derived(screen.view);
  let selection = $derived(v.selection);
</script>

<div class="stack">
  <h3 class="gold">{task(v, screen.names)}</h3>
  {#if selection}
    {@const source = selection.source}
    {#if abilities[selection.id]}
      <p>{abilities[selection.id].cost} · {abilities[selection.id].text}</p>
    {:else if source !== 'revealed' && source.kind === 'play'}
      <Card id={source.card} />
    {:else}<p>{effects[selection.id]}</p>{/if}
    {#if selection.picked.length}
      <small
        >Déjà choisi · {selection.picked
          .map((c) => choiceLabel(v, c))
          .join(' · ')}</small
      >
    {/if}
  {/if}
  {#each v.options as action (action)}
    {@const card = optionCard(v, action)}
    {@const d = action.decision}
    <div class="stack pane">
      {#if card}<Card id={card} />
      {:else if d.kind === 'prayerEffect'}<img
          src={placeArt(d.at, screen.theme)}
          alt=""
        />{/if}
      {#if detail(v, action) && d.kind !== 'pick'}<p>
          {detail(v, action)}
        </p>{/if}
      <button class="secondary full" onclick={() => ask(action)}
        >{label(v, action)}</button
      >
    </div>
  {/each}
</div>

<style>
  img {
    width: 100%;
    max-height: 130px;
    object-fit: cover;
    border-radius: 6px;
  }
</style>
