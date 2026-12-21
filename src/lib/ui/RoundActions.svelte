<script lang="ts">
  import Chevron from '@lucide/svelte/icons/chevron-right';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Theater from '@lucide/svelte/icons/theater';
  import Skip from '@lucide/svelte/icons/skip-forward';
  import type { Action } from '../engine';
  import { tick } from 'svelte';
  import { roundPreview, pieceLabel } from './board';
  import type { Screen } from './controller';
  import { label, task, choiceLabel, detail, optionCard } from './decisions';
  import { abilities, effects } from './descriptions';
  import { cardInfo, portrait } from './library';
  import { deities } from './deities';
  import { colors } from './setup';
  import Card from './Card.svelte';
  import Emblem from './Emblem.svelte';
  import Priest from './Priest.svelte';

  let {
    screen,
    submit,
  }: { screen: Screen; submit: (action: Action, piece?: string) => void } =
    $props();
  let v = $derived(screen.view);
  let actor = $derived(v.actor!);
  let player = $derived(v.players[actor]);
  let pass = $derived(v.options.find((a) => a.decision.kind === 'pass'));
  let selection = $derived(v.selection);
  function order({ decision }: Action) {
    if (decision.kind === 'ability') return 0;
    if (decision.kind === 'play')
      return cardInfo(decision.card).kind === 'Miracle' ? 1 : 2;
    return 3;
  }
  let choices = $derived(
    v.options
      .filter((a) => a.decision.kind !== 'pass')
      .sort((a, b) => order(a) - order(b)),
  );
  let pending = $state.raw<Action>();
  let projections = $derived(pending && roundPreview(v, pending));
  let index = $state(0);
  let picked = $derived(projections?.[index]);

  let previous: HTMLElement;
  function ask(action: Action, button: HTMLElement) {
    previous = button;
    index = 0;
    pending = action;
  }
  function focusConfirmation(node: HTMLElement) {
    void tick().then(() => {
      if (!node.isConnected) return;
      node
        .querySelector<HTMLElement>('.confirm')
        ?.focus({ preventScroll: true });
      node.scrollIntoView({ block: 'nearest' });
    });
  }
  async function cancel() {
    pending = undefined;
    await tick();
    previous?.focus();
  }
</script>

{#snippet symbol(type: string)}
  {#if type === 'Pouvoir divin'}<Emblem rune={player.rune} />
  {:else if type === 'Miracle'}<Sparkles size={16} />
  {:else}<Theater size={16} />{/if}
{/snippet}

{#snippet priest(id: string)}
  {@const token = v.pieces[id]}
  {#if token && token.zone.kind !== 'altar'}
    {@const owner = v.players[token.seat]}
    <Priest
      rune={owner.rune}
      color={owner.color}
      value={token.value === 'patriarch'
        ? owner.patriarch
        : token.value + (token.zone.kind === 'board' ? token.zone.boost : 0)}
      chief={token.value === 'patriarch'}
    />
  {/if}
{/snippet}

<section>
  {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  <div class="line heading">
    <div class="fill">
      <h2>{pass ? 'À vous de jouer' : task(v, screen.names)}</h2>
      <small
        ><b style:color={colors[player.color].tone}>{screen.names[actor]}</b> · {deities[
          player.rune
        ]} · {player.followers} Fidèles · {player.coins} Pièces</small
      >
    </div>
    {#if pass && !pending}
      <button
        class="secondary skip"
        aria-label="Passer mon tour sur ce lieu"
        onclick={(e) => ask(pass!, e.currentTarget)}
        ><Skip size={17} /> Passer</button
      >
    {/if}
  </div>
  {#if selection}
    {@const source = selection.source}
    <div class="context">
      {#if abilities[selection.id]}
        Pouvoir divin · {abilities[selection.id].cost} · {abilities[
          selection.id
        ].text}
      {:else if source !== 'revealed' && source.kind === 'play'}
        {@const card = cardInfo(source.card)}
        Carte {card.kind} · {card.text}
      {:else}{effects[selection.id]}{/if}
      {#if selection.picked.length}
        <p>
          Déjà choisi · {selection.picked
            .map((c) => choiceLabel(v, c))
            .join(' · ')}
        </p>
      {/if}
    </div>
  {/if}
  {#snippet option(action: Action)}
    {@const d = action.decision}
    {@const id = optionCard(v, action)}
    {#if d.kind === 'play' || d.kind === 'ability'}
      {@const card = d.kind === 'play' ? cardInfo(d.card) : undefined}
      {@const ability = d.kind === 'ability' ? abilities[d.id] : undefined}
      {@const type = card?.kind ?? 'Pouvoir divin'}
      <div class="choice" data-type={type}>
        <img alt="" src={card?.art ?? portrait(player.rune, screen.theme)} />
        <span class="fill">
          <span class="kind"
            >{@render symbol(type)}{card ? 'Carte ' + type : type}{card?.sealed
              ? ' · Sceau noir'
              : ''}</span
          >
          <strong>{card?.title ?? ability?.name}</strong>
        </span>
        {#if ability || card?.hint}<small class="cost"
            >{ability?.cost ?? card?.hint}</small
          >{/if}
        {#if !pending}<Chevron size={17} />{/if}
      </div>
    {:else}
      {#if id}<Card {id} />{/if}
      <span class="line">
        {#if d.kind === 'pick' && d.choice.field === 'piece'}
          {@render priest(String(d.choice.value))}
        {/if}
        <strong>{label(v, action)}</strong>
      </span>
    {/if}
  {/snippet}
  {#if pending}
    {@const action = pending}
    {@const d = action.decision}
    <div class="confirmation" {@attach focusConfirmation}>
      {@render option(action)}
      {#if d.kind === 'play'}<p>{cardInfo(d.card).text}</p>
      {:else if d.kind === 'ability'}<p>{abilities[d.id].text}</p>
      {:else if detail(v, action)}<p>{detail(v, action)}</p>{/if}
      {#if projections?.length}
        {#if picked?.piece}
          <div class="line wrap" role="group" aria-label="Choisir le Prêtre">
            {#each projections as { piece }, i (piece)}
              {#if piece}
                <button
                  class="target"
                  aria-pressed={i === index}
                  onclick={() => (index = i)}
                >
                  {@render priest(piece)}
                  {pieceLabel(v, piece)}
                </button>
              {/if}
            {/each}
          </div>
        {/if}
        {#if picked?.changes.length}
          <div class="projection line wrap" aria-live="polite">
            Influence
            {#each picked.changes as change (change.seat)}
              <b style:color={colors[v.players[change.seat].color].tone}
                >{screen.names[change.seat]} · {change.before} → {change.after}</b
              >
            {/each}
          </div>
        {/if}
      {:else if d.kind === 'play' || d.kind === 'ability'}<small
          >Après confirmation, les choix suivants seront obligatoires.</small
        >{/if}
      <div class="line">
        <button class="secondary fill" onclick={cancel}>Annuler</button>
        <button
          class="primary fill confirm"
          onclick={() => submit(action, picked?.piece)}>Confirmer</button
        >
      </div>
    </div>
  {/if}
  <div hidden={!!pending}>
    {#each choices as action (action)}
      {@const d = action.decision}
      <button
        class={[
          'option full',
          { secondary: d.kind !== 'play' && d.kind !== 'ability' },
        ]}
        title={label(v, action)}
        onclick={(e) => ask(action, e.currentTarget)}
      >
        {@render option(action)}
      </button>
    {/each}
  </div>
</section>

<style>
  section {
    border-top: 1px solid #494148;
    padding: 0 12px 12px;
    overflow-wrap: anywhere;
    --emblem: 19px;
    --disc: 34px;
    background: linear-gradient(130deg, #25232a, #19191f 60%);
  }
  .heading {
    min-height: 64px;
    padding: 7px 0;
  }
  .heading small {
    font-size: 0.82rem;
  }
  h2 {
    font-size: 1.28rem;
    color: var(--target);
  }
  .skip {
    padding: 0 10px;
    font-size: 0.95rem;
    gap: 4px;
  }
  .context {
    margin-bottom: 10px;
    font-size: 0.9rem;
  }
  section .heading h2 {
    font-weight: bold;
  }
  .option {
    display: flex;
    flex-direction: column;
    text-align: left;
  }
  .option + .option {
    margin-top: 8px;
  }
  .choice {
    --type: #ffda93;
    --shade: #382e24;
    --edge: #917445;
    display: flex;
    align-items: center;
    width: 100%;
    border: 1px solid var(--edge);
    background: linear-gradient(110deg, var(--shade) 45%, #20212a);
    overflow: hidden;
    min-height: 54px;
    border-radius: 10px;
    text-align: left;
    padding-right: 9px;
    gap: 9px;
  }
  .choice[data-type='Miracle'] {
    --type: #93e5e5;
    --shade: #1a3036;
    --edge: #43767c;
  }
  .choice[data-type='Intrigue'] {
    --type: #dfbaff;
    --shade: #30243c;
    --edge: #785b8d;
  }
  .choice img {
    width: clamp(48px, 15vw, 72px);
    height: auto;
    min-height: 52px;
    align-self: stretch;
    object-fit: cover;
    mask-image: linear-gradient(90deg, black 60%, transparent);
  }
  .choice .fill {
    padding-block: 5px;
  }
  .choice strong {
    display: block;
    font: bold 1.1rem var(--title);
  }
  .kind {
    display: flex;
    align-items: center;
    gap: 5px;
    font-weight: bold;
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--type);
  }
  .cost {
    max-width: 32%;
    text-align: right;
    color: var(--text);
    font-size: 0.8rem;
  }
  .confirmation {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .projection,
  .target {
    font-size: 0.88rem;
    background: #12131a;
    padding: 6px;
    border-radius: 8px;
  }
  .target {
    border: 1px solid #6c6d72;
    flex: 1 1 124px;
  }
  .target[aria-pressed='true'] {
    border: 2px solid var(--target);
    background: #342e26;
    color: var(--target);
  }
  .confirmation p {
    line-height: 1.4;
  }
  @media (max-width: 365px) {
    section {
      padding-inline: 9px;
    }
    .heading small {
      font-size: 0.76rem;
    }
    .kind {
      letter-spacing: 0.05em;
    }
  }
</style>
